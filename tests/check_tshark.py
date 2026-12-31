"""Read synthetic atlas records through TShark. Does not open a capture device."""
import argparse
import json
import os
from pathlib import Path
import struct
from zlib import crc32
import subprocess
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]


def packets(records):
    # One 802.11 record per MPDU. The HT delimiter and padding are outside it.
    groups = {'fcs': {}, 'bare': {}, 'he': {}}
    refs = {}
    for label, hex_data, fields in records:
        raw = bytes.fromhex(hex_data)
        key = raw.hex()
        if key in refs:
            continue
        spans = refs[key] = []
        if fields[0][0] == 'known1':
            # Radiotap version 0, 20 bytes, only presence bit 23 (HE).
            packet = struct.pack('<BBHI', 0, 0, 20, 1 << 23) + raw
            groups['he'].setdefault(packet, label)
            spans.append(('he', packet, -8))
        elif any(name == '0_fc' for name, *_ in fields):
            for name, pos, size in fields:
                if name.endswith('_fc'):
                    start = pos
                if name.endswith('_fcs'):
                    mpdu = raw[start:pos + size]
                    groups['fcs'].setdefault(mpdu, label)
                    spans.append(('fcs', mpdu, start))
        else:
            assert fields[0][0] == 'fc', label
            kind = 'fcs' if fields[-1][0] == 'fcs' else 'bare'
            groups[kind].setdefault(raw, label)
            spans.append((kind, raw, 0))
    return groups, refs


def write_pcap(path, link, packets):
    with path.open('wb') as stream:
        stream.write(struct.pack('<IHHIIII', 0xa1b2c3d4, 2, 4, 0, 0, 65535, link))
        for i, raw in enumerate(packets):
            stream.write(struct.pack('<IIII', 1700000000 + i, 0, len(raw), len(raw)))
            stream.write(raw)


def dissect(exe, folder, kind, packets):
    path = folder / (kind + '.pcap')
    write_pcap(path, 127 if kind == 'he' else 105, packets)
    cmd = [exe, '-n', '-r', str(path), '-o', 'wlan.check_checksum:TRUE',
           '-o', 'wlan.check_fcs:' + ('TRUE' if kind == 'fcs' else 'FALSE'), '-T', 'pdml']
    out = path.with_suffix('.pdml')
    with out.open('wb') as stream:
        subprocess.run(cmd, check=True, stdout=stream, env={**os.environ, 'WIRESHARK_CONFIG_DIR': str(folder)})
    root = ET.parse(out).getroot()
    assert len(root) == len(packets)
    return dict(zip(packets, root))



def timeline_key(raw, fcs):
    # Only the clock, sequence and trailer change as the reader moves the cursor.
    start = 28 if raw[0] == 0xd0 else 24
    body = bytearray(raw[:-4] if fcs else raw)
    body[22:24] = bytes(2)
    body[start:start+8] = bytes(8)
    return ('+' if fcs else '-') + body.hex()


def project(node, start, parent, intern, ordinal=0):
    """Keep PDML order and showname, hiding masks (available in Packet Bytes)."""
    name = node.get('name', '')
    size = int(node.get('size', 0))
    if node.get('hide') or name.startswith('_ws.') or name in ('frame', 'geninfo', 'wlan_radio'):
        return None
    if not size and not len(node) and name not in ('wlan.fcs.status', 'wlan_rsna_eapol.keydes.msgnr',
                                  'wlan.he.action.he_mimo_control.scidx', 'fake-field-wrapper'):
        return None
    pos = int(node.get('pos', 0)) + start
    if name == 'wlan.ext_tag.length':
        # 4.6.0 reports the nested length at 2*extension_offset-1 in PDML.
        # The length octet is the one immediately before the extension ID.
        pos = parent - 1
    text = node.get('showname') or node.get('show', '')
    mask, _, label = text.partition(' = ')
    bit = width = 0
    if label and all(c in ' .01' for c in mask):
        mask = mask.replace(' ', '')
        bit = len(mask) - len(mask.rstrip('.'))
        width = len(mask.strip('.'))
        text = label

    if name == 'wlan.he.action.he_mimo_control.scidx':
        # 4.6.0 exports 0/1-byte spans for these 12-bit matrices.
        assert pos == parent + ordinal * 12 // 8
        bit, width, size = ordinal * 12 % 8, 12, 2
    children = []
    for i, child in enumerate(node):
        ref = project(child, start, pos, intern, i)
        if ref is not None:
            children.append(ref)
    if not text and not children:
        return None
    return intern((name, text, pos, size, bit, width, *children))


def catalogue(records, data, refs):
    nodes, examples = {}, {}

    def intern(node):
        return nodes.setdefault(node, len(nodes))

    for label, key, fields in records:
        view = key
        if label.startswith('timeline/'):
            view = timeline_key(bytes.fromhex(key), fields[-1][0] == 'fcs')
        if view in examples:
            continue
        roots = []
        for kind, raw, start in refs[key]:
            packet = data[kind][raw]
            candidates = packet if kind != 'he' else packet.find("proto[@name='radiotap']")
            for child in candidates:
                if kind == 'he' and child.get('show') != 'HE information' and child.get('showname') != 'HE information':
                    continue
                idx = project(child, start, None, intern)
                if idx is not None:
                    roots.append(idx)
        assert roots, label
        examples[view] = roots
    def compact(obj):
        return json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    lines = ['// Generated by tests/check_tshark.py --write with TShark 4.6.0.',
             '// [filter, display, offset, length, bit, width, ...child indices]',
             'const packetNodes=[']
    lines.extend(compact(node) + ',' for node in nodes)
    lines.extend(['];', 'const packetRoots={'])
    lines.extend(compact(key) + ':' + compact(roots) + ',' for key, roots in examples.items())
    lines.append('};')
    return '\n'.join(lines) + '\n'



def check_ticks(exe, folder):
    records = json.loads(subprocess.check_output(['node', 'tests/tshark-samples.cjs', '--ticks'], cwd=ROOT))
    for trailer in (True, False):
        group = [(bytes.fromhex(raw), seq, ts, crc) for raw, seq, ts, crc in records if bool(crc) == trailer]
        path = folder / ('ticks-fcs.pcap' if trailer else 'ticks-bare.pcap')
        write_pcap(path, 105, [record[0] for record in group])
        cmd = [exe, '-n', '-r', str(path), '-o', 'wlan.check_checksum:TRUE',
               '-o', 'wlan.check_fcs:' + ('TRUE' if trailer else 'FALSE'), '-T', 'fields',
               '-e', 'wlan.seq', '-e', 'wlan.fixed.timestamp', '-e', 'wlan.fcs', '-e', 'wlan.fcs.status']
        lines = subprocess.check_output(cmd, env={**os.environ, 'WIRESHARK_CONFIG_DIR': str(folder)}).decode().splitlines()
        assert len(lines) == len(group)
        for line, (raw, seq, ts, crc) in zip(lines, group):
            expected = [seq, ts, crc.removesuffix(' [correct]'), '1' if trailer else '']
            assert line.split('\t') == expected, (raw.hex(), line, expected)
    print(len(records), 'distinct timeline packets: sequence, timestamp and FCS verified')
    return len(records)


def inspect_record(kind, node, raw):
    issues = node.findall(".//proto[@name='_ws.malformed']")
    names = {e.get('name') for e in node.iter()}
    if kind == 'he':
        assert 'radiotap.he.data_5.gi' in names and 'radiotap.he.data_6' in names
        return 'HE metadata only, no following MAC frame'
    if 'wlan.fcs.bad_checksum' in names:
        return 'intentional bad FCS'
    assert not issues, [i.get('showname') for i in issues]
    def field(key):
        return node.find(f".//field[@name='wlan.{key}']")
    if 'wlan.fixed.sae_message_type' in names:
        seq = int.from_bytes(raw[26:28], 'little')
        assert raw[24:26] == b'\x03\x00' and raw[28:30] == b'\x00\x00'
        assert field('fixed.sae_message_type').get('show') == str(seq)
        if seq == 1:
            assert len(raw) == 147 and field('fixed.finite_cyclic_group').get('show') == '19'
            assert field('fixed.scalar').get('value') == raw[32:64].hex()
            assert field('fixed.finite_field_element').get('value') == raw[64:128].hex()
            assert field('ext_tag.sae.password_identifier').get('value') == raw[131:-4].hex()
            return 'SAE Commit · Group 19'
        assert seq == 2 and len(raw) == 68
        assert field('fixed.send_confirm').get('show') == '1'
        assert field('fixed.confirm').get('value') == raw[32:-4].hex()
        return 'SAE Confirm · Send-Confirm 1'
    if raw[0] == 0x54 and len(raw) == 29:
        assert raw[16] & 3 == 2 and int(field('ndp.token.number').get('show'), 0) == raw[16] >> 2
        stations = node.findall(".//field[@name='wlan.he_ndp.sta_info.aid11']")
        assert [int(f.get('show'), 0) for f in stations] == [3, 4]
        return 'HE NDPA · two stations'
    if 'wlan.he.action.he_mimo_control.scidx' in names:
        tones = [2, *range(4, 121, 4), 122]
        matrices = node.findall(".//field[@name='wlan.he.action.he_mimo_control.scidx']")
        assert len(raw) == 164 and len(matrices) == 64
        token = (int.from_bytes(raw[26:31], 'little') >> 30) & 63
        assert token in (11, 12) and int(field('he.mimo.sounding_dialog_token_num').get('show')) == token
        bits = int.from_bytes(raw[32:128], 'little')
        for i, sc in enumerate([-k for k in reversed(tones)] + tones):
            phi, psi = (bits >> (12*i)) & 127, (bits >> (12*i+7)) & 31
            assert matrices[i].get('showname') == f'SCIDX: {sc}, φ11:{phi}, ψ21:{psi}'
        return 'HE MU · 64 matrices · 32 B ΔSNR checked separately'
    return 'OK'


def review_capture(exe, folder, packets):
    # Mark FCS presence explicitly so opening this file needs no WLAN preferences.
    header = struct.pack('<BBHIB', 0, 0, 9, 1 << 1, 0x10)
    path = folder / 'sae-he.pcap'
    write_pcap(path, 127, [header + packet for packet in packets])
    cmd = [exe, '-n', '-r', str(path), '-o', 'wlan.check_checksum:TRUE', '-T', 'pdml']
    doc = ET.fromstring(subprocess.check_output(cmd, env={**os.environ, 'WIRESHARK_CONFIG_DIR': str(folder)}))
    assert len(doc) == len(packets) == 8
    for raw, packet in zip(packets, doc):
        assert packet.find(".//proto[@name='_ws.malformed']") is None
        assert packet.find(".//field[@name='wlan.fcs.status']").get('show') == '1'
        assert packet.find(".//field[@name='wlan.fcs']").get('value') == raw[-4:].hex()
    print('Eight complete SAE / HE records, FCS verified:', path)


def audit(exe, folder, version, records, refs, results, tick_count):
    # Map every page, mode, condition and step back to the exact PCAP record(s).
    index = {}
    for kind, packets in results.items():
        for i, (raw, node) in enumerate(packets.items(), 1):
            status = inspect_record(kind, node, raw)
            index[kind, raw] = (kind + ' #' + str(i), status)
            if kind == 'fcs':
                good = crc32(raw[:-4]) == int.from_bytes(raw[-4:], 'little')
                check = node.find(".//field[@name='wlan.fcs.status']")
                assert check is not None and check.get('show') == str(int(good)), (kind, i)
            if status != 'OK':
                print(kind, i, status)
    assert sum(status == 'intentional bad FCS' for _, status in index.values()) == 4
    for prefix, expected in [('SAE Commit', 2), ('SAE Confirm', 2), ('HE MU', 2), ('HE NDPA', 2)]:
        assert sum(status.startswith(prefix) for _, status in index.values()) == expected
    packets = [raw for (_, raw), (_, status) in index.items() if status.startswith('SAE ')]
    announcements = {raw[16] >> 2: raw for (_, raw), (_, status) in index.items() if status.startswith('HE NDPA')}
    reports = {(int.from_bytes(raw[26:31], 'little') >> 30) & 63: raw
               for (_, raw), (_, status) in index.items() if status.startswith('HE MU')}
    for token in (11, 12):
        packets.extend([announcements[token], reports[token]])
    review_capture(exe, folder, packets)
    lines = ['# 报文解析逐项核对', '', version, '',
             '[在 Wireshark 打开八份样例](sae-he.pcap) · 第 1～4 帧为 SAE 交换，后四帧按令牌 11、12 将 HE NDPA 和反馈配对。文件顺序仅供核对。', '',
             f'共 {len(records)} 个样例入口或布局，去重后 {len(refs)} 串字节。A-MPDU 分开解析每个 MPDU。'
             f'另核验时间轴的 {tick_count} 个不同报文的序号、时间戳和 FCS。', '',
             '按下表编号可在 [含 FCS](fcs.pcap)、[不含 FCS](bare.pcap)、[HE 接收元数据](he.pcap) 中定位。'
             '相同编号表示多个页面复用了同一记录。HE 只解析 Radiotap 部分。错误 FCS 为故意损坏的样例。'
             'SAE 整帧逐字段核对，未执行身份验证。HE 的 64 组角度由 TShark 解析，32 字节差值另行核对。OK 表示该记录未触发意外的解析错误。', '',
             '| 入口 / 技术 / 模式 / 条件 / 步骤 | 字节数 | PCAP 记录 | 解析情况 |',
             '| --- | ---: | --- | --- |']
    for label, key, fields in records:
        entries = [index[kind, packet] for kind, packet, start in refs[key]]
        numbers = ', '.join(num for num, _ in entries)
        notes = ', '.join(dict.fromkeys(note for _, note in entries))
        lines.append(f'| {label} | {len(key)//2} | {numbers} | {notes} |')
    (folder / 'audit.md').write_text('\n'.join(lines) + '\n', encoding='utf8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--tshark', default='tshark')
    parser.add_argument('--out', type=Path, default=ROOT / 'tmp' / 'tshark')
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    version = subprocess.check_output([args.tshark, '-v']).splitlines()[0].decode()
    print(version)
    folder = args.out.resolve()
    folder.mkdir(parents=True, exist_ok=True)
    records = json.loads(subprocess.check_output(['node', 'tests/tshark-samples.cjs'], cwd=ROOT))
    groups, refs = packets(records)
    print(len(records), 'sources,', len(refs), 'distinct byte strings')
    if ' 4.6.0 ' not in version:
        raise RuntimeError('The offline reference requires TShark 4.6.0')
    results = {}
    for kind, items in groups.items():
        (folder / (kind + '.json')).write_text(json.dumps(list(items.values())), encoding='utf8')
        data = results[kind] = dissect(args.tshark, folder, kind, items)
        print(kind, len(data), 'records')
    js = catalogue(records, results, refs)
    path = ROOT / 'src/frames/packet-pdml.js'
    if args.write:
        path.write_text(js, encoding='utf8', newline='\n')
    elif path.read_text(encoding='utf8') != js:
        raise RuntimeError('Offline packet trees differ from the TShark run')
    tick_count = check_ticks(args.tshark, folder)
    audit(args.tshark, folder, version, records, refs, results, tick_count)
    print('Reference and per-sample index checked:', folder / 'audit.md')


if __name__ == '__main__':
    main()
