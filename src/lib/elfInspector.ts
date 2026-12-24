import { AttachedBinaryMeta } from '../types/mzd';
import { sha256Hex } from './packager';

const MACHINE_LABELS: Record<number, string> = {
  0x03: 'x86 (32-bit)',
  0x28: 'ARM 32-bit (ARMv7)',
  0x3e: 'x86-64 (64-bit)',
  0xb7: 'ARM64 / AArch64',
  0x08: 'MIPS',
};

export interface InspectedBinary {
  meta: AttachedBinaryMeta;
  bytes: Uint8Array;
}

export async function inspectHeadunitBinary(file: File): Promise<InspectedBinary> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const sha256 = await sha256Hex(bytes);

  let isElf = false;
  let isArm32 = false;
  let architectureLabel = 'Không xác định (không phải ELF)';

  // ELF header layout:
  // 0..4   = 0x7F 'E' 'L' 'F'
  // 4      = EI_CLASS (1 = 32-bit, 2 = 64-bit)
  // 5      = EI_DATA  (1 = little-endian, 2 = big-endian)
  // 18..20 = e_machine (uint16)
  if (
    bytes.length >= 20 &&
    bytes[0] === 0x7f &&
    bytes[1] === 0x45 &&
    bytes[2] === 0x4c &&
    bytes[3] === 0x46
  ) {
    isElf = true;
    const eiClass = bytes[4];
    const littleEndian = bytes[5] === 1;
    const eMachine = littleEndian
      ? bytes[18] | (bytes[19] << 8)
      : (bytes[18] << 8) | bytes[19];

    const baseArch = MACHINE_LABELS[eMachine] ?? `ELF e_machine 0x${eMachine.toString(16)}`;
    if (eMachine === 0x28 && eiClass === 1) {
      isArm32 = true;
      architectureLabel = 'ELF32 · ARM 32-bit (ARMv7 CMU tương thích)';
    } else {
      architectureLabel = `${eiClass === 2 ? 'ELF64' : 'ELF32'} · ${baseArch}`;
    }
  }

  return {
    meta: {
      name: file.name,
      sizeBytes: bytes.byteLength,
      sha256,
      isElf,
      isArm32,
      architectureLabel,
    },
    bytes,
  };
}
