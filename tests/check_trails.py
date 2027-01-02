"""Cross-check walkthrough bytes offline. Requires Scapy 2.6.1 and Node.js."""
import json
from pathlib import Path
import subprocess
from zlib import crc32

from scapy.layers.dot11 import Dot11, Dot11FCS
from scapy.layers.eap import EAP, EAPOL, EAPOL_KEY


def delimiter_crc(header):
    # Same wire bit order as in the UI, but use a left-shifting register.
    reg = 0xff
    for octet in header:
        for bit in range(8):
            feedback = (reg >> 7) ^ ((octet >> bit) & 1)
            reg = ((reg << 1) & 0xff) ^ (7 if feedback else 0)
    return int(f"{reg ^ 255:08b}"[::-1], 2)


def check_mac(data, damaged=False):
    frame = Dot11FCS(data)
    assert bytes(frame) == data and frame.addr1, key
    assert (frame.fcs != crc32(data[:-4])) == damaged, key
    return frame


def check_elements(data):
    while data:
        assert len(data) >= 2 and data[1] + 2 <= len(data), key
        tag, value = data[0], data[2:2 + data[1]]
        if tag == 201:
            assert (1 + (value[0] >> 4)) * value[1] == len(value)-4, key
            if value[1] in (13, 16):
                assert int.from_bytes(value[11:15], 'little') == crc32(b'Studio'), key
        if tag == 71:
            rest = value[1:]
            while rest:
                assert rest[0] == 0 and 2 + rest[1] <= len(rest), key
                check_elements(rest[2:2 + rest[1]])
                rest = rest[2 + rest[1]:]
        if tag == 196:
            check_elements(value)
        if tag == 216 and value[0] & 12 == 8:
            assert value[1] & 32, key  # Last Broadcast Parameter Set
            if key.startswith('rtwt/'):
                assert len(value) == 13 and value[8] & 1, key
                assert int.from_bytes(value[1:3], 'little') >> 7 & 7 == 4, key
                assert value[10:] == bytes([1, 64, 0]), key
            else:
                assert len(value) == 10, key
        data = data[2 + data[1]:]


def check_stream(data, mode, condition):
    cursor = 0
    for i in range([1, 4, 2][mode]):
        hit = i == (1 if mode == 1 else 0)
        length = len(data)
        if mode:
            assert cursor % 4 == 0 and data[cursor + 3] == 0x4e, key
            header = data[cursor:cursor+2]
            assert (delimiter_crc(header) != data[cursor+2]) == (hit and condition == 2), key
            # This fixture damages only the CRC byte. Length remains readable for cross-checking.
            length = int.from_bytes(header, 'little') >> 4
            cursor += 4
        mpdu = check_mac(data[cursor:cursor+length], hit and condition == 1)
        assert mpdu.type == 2 and mpdu.subtype == 8 and mpdu.SC >> 4 == 100+i, key
        cursor += length
        if cursor < len(data):
            cursor += (-cursor) % 4
    assert cursor == len(data), key


root = Path(__file__).resolve().parents[1]
samples = json.loads(subprocess.check_output(['node', 'tests/trail-samples.cjs'], cwd=root))
seen = set()
for key, sample in samples.items():
    body = bytes.fromhex(sample['hex'])
    if body in seen:
        continue
    seen.add(body)
    topic, m, c, step = key.split('/')
    label = sample['label']
    if topic in ('fec','dcm','stbc'):
        assert len(body) == 12 and body[:4] == bytes.fromhex('e0420600'), key
        assert body[5] in (0, 16, 32, 128) and body[10] == (2 if body[5] == 128 else 1), key
        continue
    if label == '读元数据':
        assert len(body) == 12 and body[0:4] == bytes.fromhex('60420600'), key
        assert body[5] & 15 == 4 and body[10] == 1, key
        assert (body[8] >> 4 & 3, body[8] >> 6) in {(0, 2), (1, 2), (2, 3)}, key
        continue
    if topic == 'amsdu' and step == '0':
        check_stream(body, int(m), int(c))
        continue
    if topic == 'sounding' and body[0] == 0x54:
        ndpa = check_mac(body)
        assert (ndpa.type, ndpa.subtype, len(body)) == (1, 5, 29), key
        assert body[16] == (11 + int(step))*4 + 2, key
        for offset, aid in [(17, 3), (21, 4)]:
            sta = int.from_bytes(body[offset:offset+4], 'little')
            assert (sta & 2047, sta >> 11 & 127, sta >> 18 & 127) == (aid, 0, 8), key
            assert (sta >> 25 & 3, sta >> 27 & 1, sta >> 28) == (1, 1, 0), key
        continue
    if label in ('压缩反馈', '核对报告'):
        report = check_mac(body)
        assert (report.type, report.subtype, body[24:26]) == (0, 13, b'\x1e\x00'), key
        token = 11 if topic == 'sounding' and c == '1' else 12
        assert int.from_bytes(body[26:31], 'little') == (token << 30) | 0x04008408, key
        assert len(body) == 164 and body[31] == 12, key
        assert body[32:35] == bytes.fromhex('a32441'), key
        # The 4.6 dissector stops at the end of the matrices. Check both
        # signed nibbles of each following MU Exclusive octet independently.
        delta = [(b >> shift) & 15 for b in body[128:-4] for shift in (0, 4)]
        assert [x-16 if x >= 8 else x for x in delta] == [1, 2, 1, 0, -1, -2, -1, 0]*8, key
        continue
    frame = check_mac(body, label == 'HE TB · B' and c == '2')
    if topic == 'uora' and body[0] == 0x24:
        # IEEE 802.11be-2024, HE variant, Table 9-46j and Fig. 9-90h.
        common = int.from_bytes(body[16:24], 'little')
        user = int.from_bytes(body[24:29], 'little')
        assert (common & 15, common >> 18 & 3, common >> 16 & 1) == (0, 0, 0), key
        assert (user & 4095, user >> 12 & 1, user >> 13 & 127) == (0, 0, 53), key
        assert (user >> 26 & 31) + 1 == 2 and user >> 31 & 1 == 0, key
    if topic == 'addba' and body[24:26] == bytes([3, 2]):
        assert len(body) == 34 and body[28:30] == bytes([37, 0]), key
        param = int.from_bytes(body[26:28], 'little')
        assert param & 0x7ff == 0 and param >> 12 in (0, 6), key
        assert (body[15] if param & 0x800 else body[9]) == 2, key
    if topic == 'emlsr' and body[0] == 0x24:
        assert body[10:16] == bytes.fromhex('020000000003') and len(body) == 33, key
        assert body[16] & 15 == 3 and int.from_bytes(body[2:4], 'little') == 200, key
        user = int.from_bytes(body[24:29], 'little')
        assert user & 4095 in (3, 4) and (user >> 13) & 127 == 61, key
    if topic == 'emlsr' and body[0] == 0xc4:
        assert len(body) == 14 and body[9] == 3 and body[2:4] == bytes([140, 0]), key
    if topic == 'direct':
        assert body[24:30] == bytes.fromhex('04 09 50 6f 9a 09') and body[31] == 5, key
        assert body[32] == 221 and body[33] == len(body)-38, key
        assert body[34:38] == bytes.fromhex('50 6f 9a 09'), key
        attrs = {}
        for pos in range(38, len(body)-4, 4):
            assert body[pos+1:pos+3] == bytes([1, 0]), key
            attrs[body[pos]] = body[pos+3]
        if body[30] in (0, 1):
            assert attrs[4] >> 1 in (8, 12, 15), key
        if body[30] in (1, 2):
            assert attrs[0] in (0, 9), key
    if topic == 'aware':
        assert body[24:30] == bytes.fromhex('04 09 50 6f 9a 18'), key
        attr = body[31:-4]
        assert attr[0] == 16 and int.from_bytes(attr[1:3], 'little') == len(attr)-3, key
        assert attr[3] == 9 and attr[6:13] == bytes.fromhex('02 00 00 00 00 12 03'), key
        if body[30] == 5:
            assert attr[4] == 0 and attr[13:] == bytes([8, 7]), key
        else:
            assert body[30] == 6 and attr[4] == 0x11 and attr[13:] == bytes.fromhex('10 02 00 00 00 00 13'), key
    if frame.type == 1 and frame.subtype == 10:
        assert int.from_bytes(body[2:4], 'little') == 0xc003, key
    if frame.type == 2 and frame.subtype == 12:
        if topic == 'bsr':
            assert len(body) == 34 and body[1] == 0x81, key
            assert body[24:26] == b'\x20\x00', key  # TID 0, No Ack
            # Scapy's Dot11.ID is a network-order ShortField. Duration is little endian.
            assert int.from_bytes(body[2:4], 'little') == 768 - 16 - (48 + 5 * 144 // 10), key
            report = int.from_bytes(body[26:30], 'little')
            assert report & 0xffff == 0x404f, key  # HE, BSR, BE only, scaling factor 1
            assert body[28] == body[29] == (3 if step == '1' else 0 if c == '1' else 2), key
        else:
            assert len(body) == 30 and body[24] & 15 == 6, key
    if topic == 'hwmp' and frame.subtype == 13:
        assert body[24:28] == bytes([13, 1, 131, 31]) and len(body) == 63, key
        assert body[31:37] == bytes.fromhex('020000000003'), key
        assert int.from_bytes(body[37:41], 'little') in (41, 42, 43), key
        check_elements(body[26:-4])
    if topic == 'gcr' and frame.subtype == 9:
        assert body[16:26] == bytes.fromhex('0c00400601005e000001'), key
        assert body[26] in (0, 1) and body[27:-4] == bytes(7), key
    if frame.type == 2 and frame.subtype == 0 and topic in ('mesh','retry','macaddr','multicast'):
        assert len(body) == (37 if body[1] & 3 == 3 else 31), key
        assert body[-7:-4] == b'AA\x03' and frame.SC == 37 * 16, key
        continue
    if frame.type == 2 and frame.subtype == 0:
        assert frame.haslayer(EAPOL) and frame[EAPOL].len == len(body)-40, key
        if frame[EAPOL].type == 3:
            assert frame.haslayer(EAPOL_KEY), key
            assert frame[EAPOL_KEY].key_data_length == len(body)-135, key
            assert frame[EAPOL_KEY].key_replay_counter == (int(label[1])+1)//2, key
        else:
            assert frame.haslayer(EAP) and frame[EAP].len == frame[EAPOL].len, key
            if frame[EAP].code == 4:
                assert frame[EAP].id == 9 and body[36:-4] == bytes.fromhex('04 09 00 04'), key
    if frame.type == 0:
        offset = {0:28, 1:30, 2:34, 3:30, 4:24, 5:36, 8:36, 11:30}.get(frame.subtype)
        if frame.subtype == 11 and body[24:26] == b'\x03\x00':
            assert body[28:30] == bytes(2)
            if body[26:28] == b'\x01\x00':
                assert len(body) == 147 and body[30:32] == b'\x13\x00'
                assert body[128:-4] == b'\xff\x0d\x21psk4internet'
                offset = 128
            else:
                assert body[26:28] == b'\x02\x00' and body[30:32] == b'\x01\x00'
                assert len(body) == 68 and len(body[32:-4]) == 32
                offset = 64
        if frame.subtype == 13 and body[24] == 6:
            offset = 38 if body[25] == 1 else 40
        if frame.subtype == 13 and body[24:26] == bytes([0, 4]):
            offset = 26
        if frame.subtype == 13 and body[24:26] == bytes([5, 5]):
            assert body[26] == 17, key
            offset = 27
            if len(body) == 61:
                assert body[27:29] == body[42:44] == bytes([52, 13]), key
                assert (body[34], body[40], body[49], body[55]) == (3, 44, 4, 48), key
        if frame.subtype == 13 and body[24:31] == bytes.fromhex('04 09 50 6f 9a 1a 01'):
            if body[31] == 1:
                assert body[32:36] == bytes.fromhex('00 10 01 00') and body[36] in (0, 1), key
        if frame.subtype == 13 and body[24:26] == bytes([4, 34]):
            control = int.from_bytes(body[26:28], 'little')
            length_pos = 39 + (control & 31)
            assert control & 0x1000 and body[length_pos] == len(body)-length_pos-5, key
        if offset:
            check_elements(body[offset:-4])

print(f'Walkthrough checks passed for {len(seen)} distinct byte sequences.')
