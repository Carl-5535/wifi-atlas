"""Optional decoder cross-check for synthetic examples. No radio or capture required."""
from pathlib import Path
import json
import subprocess
from zlib import crc32

import scapy
from scapy.layers.dot11 import Dot11FCS, Dot11Elt, Dot11EltRSN, Dot11EltCSA

root = Path(__file__).resolve().parents[1]
samples = json.loads(subprocess.check_output(["node", "tests/frame-samples.cjs"], cwd=root))
frames = {}
for key, sample in samples.items():
    body = bytes.fromhex(sample)
    frame = Dot11FCS(body)
    assert frame.fcs == crc32(body[:-4]), key
    assert bytes(frame) == body, key
    frames[key] = frame

# Scapy 2.6.1 stops at Public Action. Interpret the remaining bytes separately.
for mask in range(512):
    frame = frames["fd" + str(mask)]
    assert (frame.type, frame.subtype, frame.payload.category) == (0, 13, 4)
    payload = bytes(frame.payload.payload)
    assert payload[0] == 34
    ctrl = int.from_bytes(payload[1:3], "little")
    assert ctrl >> 5 == mask
    assert int.from_bytes(payload[3:11], "little") == 40 * 1024
    assert int.from_bytes(payload[11:13], "little") == 100
    ssid = b"Studio"
    name = crc32(ssid).to_bytes(4, "little") if ctrl & 0x40 else ssid
    assert 1 + (ctrl & 31) == len(name)
    assert payload[13:13 + len(name)] == name
    rest = payload[13 + len(name):]
    if ctrl & 0x1000:
        assert rest[0] == len(rest) - 1
        rest = rest[1:]
    fields = [(5, "2b10"), (10, "8525"), (7, "03"), (8, "00"),
              (11, "c000844100"), (9, "00"), (13, "341200")]
    assert rest.hex() == "".join(hexval for bit, hexval in fields if ctrl & (1 << bit))

upr = frames["upr"]
assert (upr.type, upr.subtype, upr.addr1) == (0, 5, "ff:ff:ff:ff:ff:ff")
assert upr.payload.timestamp == 40960 and upr.payload.beacon_interval == 100
assert upr[Dot11Elt].info == b"Studio"
rsn = upr[Dot11EltRSN]
assert (rsn.len, rsn.mfp_required, rsn.mfp_capable) == (26, 1, 1)
assert [s.suite for s in rsn.akm_suites] == [8]
assert rsn.group_cipher_suite.cipher == 4
assert rsn.group_management_cipher_suite.cipher == 6
for i, types in enumerate([[2], [8], [2, 8]]):
    assert [s.suite for s in frames["rsn" + str(i)][Dot11EltRSN].akm_suites] == types
for i, count in enumerate([3, 1, 0], 1):
    ie = frames["csa" + str(i)][Dot11EltCSA]
    assert (ie.new_channel, ie.mode, ie.channel_switch_count) == (44, 1, count)
assert not frames["csa0"].haslayer(Dot11EltCSA)
assert frames["bss5"].payload.AID & 0x3fff == 3
assert frames["bss6"].payload.status == 18
assert frames["tim"][Dot11Elt:2].info == bytes.fromhex("00 03 01 08")
assert frames["ftm2"][Dot11Elt:2].info[8] == 0x40
assert frames["rnr3"][Dot11Elt:2].info.hex() == "00088325ff02000000000322"
for variant in (4, 5):
    tbtt = bytes(frames["rnr" + str(variant)][Dot11Elt:2].info)[4:]
    assert tbtt[7:11] == crc32(b"Studio").to_bytes(4, "little")
    assert tbtt[11:13] == bytes([2, 127])
assert [frames["rts"+str(i)].subtype for i in range(3)] == [11, 12, 13]
assert (frames["blockack1"].type, frames["blockack1"].subtype) == (1, 9)
assert frames["ampdu2"].SC >> 4 == 101
assert frames["roam7"].payload.current_AP == frames["roam2"].addr2
assert frames["roam7"].addr1 == frames["roam8"].addr2
assert frames["roam8"].payload.status == 0
assert frames["roam5"].payload.algo == 2
assert frames["roam6"].payload.seqnum == 2
assert frames["ftm6"].subtype == 13
assert frames["blockack7"].subtype == 8
assert frames["blockack7"].addr1 == frames["blockack1"].addr2
assert frames["mlo0"].addr3 != frames["mlo1"].addr3

# Check the unparsed payloads independently of the website's field boundaries.
def body_of(key):
    return bytes(frames[key])[24:-4]


assert body_of("roam1")[:5].hex() == "050511340d"
assert body_of("roam2")[:9].hex() == "0a0717010000053410"
assert body_of("roam3")[5:] == body_of("roam2")[9:15]
assert body_of("roam4").hex() == "0a08170700"
assert body_of("blockack4").hex() == "030009021000004006"
assert body_of("blockack5").hex() == "030109000002100000"
assert body_of("ftm7")[:4].hex() == "04210007"
assert int.from_bytes(body_of("ftm7")[10:16], "little") == 10400400
assert body_of("twt1")[:6].hex() == "16060cd80f00"
assert int.from_bytes(body_of("twt1")[8:16], "little") == 1024000
assert body_of("twt1")[16:].hex() == "08640000"
for key, frame in frames.items():
    if (frame.type, frame.subtype) not in ((0, 8), (0, 5)):
        continue
    ies = body_of(key)[12:]
    while ies:
        assert len(ies) >= 2, key
        length = ies[1] + 2
        assert length <= len(ies), key
        if ies[0] == 255 and ies[2] == 107:
            assert ies[5] == length - 5, key  # Common Info only in these samples
        ies = ies[length:]
assert body_of("bw3202")[-5:].hex() == "040f1f00c0"
for variant, channel in enumerate((6, 1, 11), start=3):
    assert body_of("acs" + str(variant))[-3:] == bytes([3, 1, channel])
# Independent 20 MHz subset, IEEE 802.11ax-2021 Table 9-29i (HE Trigger).
# Map the seven-bit field to (tones, one-based position), not an HE-SIG-B layout.
he_ru_20 = {53: (106, 1), 54: (106, 2), 61: (242, 1)}
for variant, allocations in enumerate([[(106, 1), (106, 2)], [(242, 1), (242, 1)], [(106, 2), (106, 1)]]):
    trigger = frames["ofdma" + str(variant)]
    assert (trigger.type, trigger.subtype) == (1, 2)
    common = int.from_bytes(bytes(trigger)[16:24], "little")
    assert (common & 15, (common >> 18) & 3, (common >> 20) & 3) == (0, 0, 1)
    assert (common >> 4) & 4095 == (454 if variant == 1 else 448)
    for i, ru in enumerate(allocations):
        user = int.from_bytes(bytes(trigger)[24 + 6*i:29 + 6*i], "little")
        assert (user & 4095, (user >> 12) & 1, (user >> 26) & 7) == (i + 3, 0, i if variant == 1 else 0)
        assert he_ru_20[(user >> 13) & 127] == ru
print(f"Scapy {scapy.__version__}: {len(samples)} frame round trips and FCS checks, 512 FD layouts, selected IE and control fields verified")
