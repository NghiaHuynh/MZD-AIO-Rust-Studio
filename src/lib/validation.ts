import { FIRMWARE_PROFILES, TWEAK_CATALOG } from '../data/catalog';
import { AioState, AttachedBinaryMeta, ConflictIssue, FirmwareProfile } from '../types/mzd';

export function getActiveFirmware(state: AioState): FirmwareProfile {
  return (
    FIRMWARE_PROFILES.find((item) => item.id === state.firmwareId) ?? FIRMWARE_PROFILES[1]
  );
}

export function getEnabledTweaks(state: AioState) {
  return TWEAK_CATALOG.filter((tweak) => state.tweaks[tweak.id]?.enabled);
}

export function analyzeConfiguration(
  state: AioState,
  attachedHeadunit?: AttachedBinaryMeta | null
): ConflictIssue[] {
  const issues: ConflictIssue[] = [];
  const firmware = getActiveFirmware(state);
  const enabledTweaks = getEnabledTweaks(state);
  const enabledIds = new Set(enabledTweaks.map((t) => t.id));

  if (firmware.requiresSerial) {
    issues.push({
      id: 'fw-usb-locked',
      severity: 'error',
      title: `Firmware ${firmware.version} khóa autorun.sh qua USB`,
      detail:
        'Mazda đã chặn thực thi script tự động từ USB kể từ 59.00.502. Bạn cần ID7 Recovery đã cài từ bản cũ hoặc truy cập root qua cổng nối tiếp (Serial USB-to-TTL) để chạy gói.',
      relatedIds: [firmware.id],
    });
  } else if (firmware.usbStatus === 'caution') {
    issues.push({
      id: 'fw-caution',
      severity: 'warning',
      title: `Firmware ${firmware.version} là bản cuối hỗ trợ USB trực tiếp`,
      detail:
        'Hãy bật giữ ID7 Recovery trong mục Sao lưu & An toàn để tránh mất quyền cài tweak nếu cập nhật lên v59.00.502+ hoặc v70.',
      relatedIds: [firmware.id],
    });
  }

  // Mutual conflicts
  const seenPairs = new Set<string>();
  for (const tweak of enabledTweaks) {
    for (const conflictId of tweak.conflictsWith) {
      if (enabledIds.has(conflictId)) {
        const key = [tweak.id, conflictId].sort().join('::');
        if (!seenPairs.has(key)) {
          seenPairs.add(key);
          const other = TWEAK_CATALOG.find((item) => item.id === conflictId);
          issues.push({
            id: `conflict-${key}`,
            severity: 'error',
            title: `Xung đột giữa "${tweak.name}" và "${other?.name ?? conflictId}"`,
            detail:
              'Hai tweak này chỉnh sửa cùng một thành phần giao diện trên CMU. Hãy tắt một trong hai trước khi xuất gói cài đặt.',
            relatedIds: [tweak.id, conflictId],
          });
        }
      }
    }

    if (firmware.numericOrder < tweak.minFirmwareOrder) {
      issues.push({
        id: `fw-min-${tweak.id}`,
        severity: 'warning',
        title: `"${tweak.name}" có thể không tương thích ${firmware.version}`,
        detail: `Tweak này yêu cầu firmware tối thiểu ${Math.floor(tweak.minFirmwareOrder / 100000)}.${String(
          Math.floor((tweak.minFirmwareOrder % 100000) / 1000)
        ).padStart(2, '0')}.xxx.`,
        relatedIds: [tweak.id, firmware.id],
      });
    }
  }

  // Safety checks
  if (!state.safety.backupJciBeforePatch && state.executionMode === 'install') {
    issues.push({
      id: 'no-backup',
      severity: 'warning',
      title: 'Chưa bật sao lưu thư mục /jci gốc',
      detail:
        'Nên giữ tùy chọn sao lưu trước khi vá để có thể khôi phục nếu một tweak gặp lỗi trên màn hình xe.',
      relatedIds: ['backupJciBeforePatch'],
    });
  }

  if (enabledIds.has('ssh_bringback')) {
    const keyOnly = Boolean(state.tweaks.ssh_bringback?.params.keyOnly);
    if (!keyOnly) {
      issues.push({
        id: 'ssh-password-warning',
        severity: 'warning',
        title: 'SSH Bringback đang cho phép mật khẩu',
        detail:
          'Để tránh rủi ro khi bật Wi-Fi trên xe, khuyến nghị bật chế độ chỉ xác thực bằng SSH Key.',
        relatedIds: ['ssh_bringback'],
      });
    } else {
      issues.push({
        id: 'ssh-info',
        severity: 'info',
        title: 'Đã bật SSH ở chế độ khóa bảo mật',
        detail:
          'Hãy chép public key của bạn vào file authorized_keys trước khi kích hoạt SSH trên CMU.',
        relatedIds: ['ssh_bringback'],
      });
    }
  }

  if (enabledIds.has('android_auto')) {
    if (firmware.numericOrder >= 7000000) {
      issues.push({
        id: 'aa-v70-conflict',
        severity: 'error',
        title: `Không nên cài Android Auto không chính thức trên ${firmware.version}`,
        detail:
          'Từ firmware v70 trở lên, Mazda đã tích hợp sẵn Apple CarPlay / Android Auto gốc. Cài chồng gói headunit cũ có thể gây xung đột hoặc treo màn hình CMU.',
        relatedIds: ['android_auto', firmware.id],
      });
    }
    if (!attachedHeadunit) {
      issues.push({
        id: 'aa-missing-binary',
        severity: 'warning',
        title: 'Chưa đính kèm tệp nhị phân headunit ARMv7',
        detail:
          'Công cụ không tự tải file thực thi bên thứ ba. Hãy tải tệp headunit ARMv7 từ kho mã nguồn cộng đồng (Trevelopment/MZD-AIO hoặc gartnera/headunit) rồi đính kèm trong mục Android Auto để nhúng thật vào gói USB ZIP.',
        relatedIds: ['android_auto'],
      });
    } else if (!attachedHeadunit.isElf || !attachedHeadunit.isArm32) {
      issues.push({
        id: 'aa-invalid-elf',
        severity: 'error',
        title: `Tệp “${attachedHeadunit.name}” không phải nhị phân ELF32 ARMv7`,
        detail: `Phát hiện định dạng: ${attachedHeadunit.architectureLabel}. Màn hình Mazda CMU sử dụng vi xử lý ARM Cortex-A9 32-bit nên sẽ không chạy được tệp này.`,
        relatedIds: ['android_auto'],
      });
    }
  }

  if (state.executionMode === 'install' && enabledTweaks.length === 0 && !state.theme.enabled) {
    issues.push({
      id: 'empty-selection',
      severity: 'warning',
      title: 'Chưa chọn tweak hoặc giao diện nào',
      detail: 'Gói xuất ra sẽ chỉ chứa kịch bản khung và cấu hình an toàn mà không áp dụng thay đổi.',
      relatedIds: [],
    });
  }

  return issues;
}
