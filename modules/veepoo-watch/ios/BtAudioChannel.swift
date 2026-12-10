import CoreBluetooth
import Foundation

/**
 * Soatning klassik Bluetooth'i: qo'ng'iroqda soat dinamigi va mikrofoni orqali gaplashish ("BT звонок") va musiqa
 * soat dinamigidan ("Медиа-аудио"), hamda soat telefon bilan audio aloqada ekanligi ("Подключено").
 *
 * iOS SDK'da buning uchun faqat yoqish (`veepooSDK_openDeviceBTSwitch`) va holat bloki bor; o'qish va kalitlarni
 * o'zgartirish uchun Android SDK yuboradigan kadrlar to'g'ridan-to'g'ri yoziladi (AAR'dan olingan,
 * WatchController.kt dagi izohga qarang):
 * - o'qish: `BD 02`, yozish: `BD 01 <bt> <audio> 01` (bt: 0 o'chiq, 1 yoqiq + avto-ulanish);
 * - javob: `BD <op> <natija> <holat> <bt> <audio> <juftlangan>` — op 1 yozish, 2 o'qish, 3 soatning o'zi xabari,
 *   0 qo'llanmaydi; natija 1 — muvaffaqiyat; holat 0 uzilgan, 1 ulangan, 2 ulanishni kutyapti.
 * JS'ga Android bilan bir xil "btInfo" hodisasi ketadi.
 *
 * Foydalanuvchi qarori (2026-12-08): qo'ng'iroq soatda, musiqa telefonda. Android'dagi kabi har ulanishda media
 * kaliti o'chiriladi, agar foydalanuvchi uni ilovadan yoqmagan bo'lsa.
 *
 * Sinalmagan: birinchi sinovda jurnaldagi "[bt]" qatorlari (soat javobi baytlari) tekshiriladi.
 */
final class BtAudioChannel {
  private static let mediaKey = "veepooWatch.btMediaOnWatch"
  private static let statusNames: [UInt8: String] = [0: "DISCONNECTED", 1: "CONNECTED", 2: "BROADCASTING"]

  private let emit: (_ type: String, _ fields: [String: Any]) -> Void
  private let log: (String) -> Void
  /// Shu ulanishda media kaliti avtomatik o'chirildi yoki foydalanuvchi o'zi tanladi: qayta tegilmaydi.
  private var mediaOffSent = false

  init(emit: @escaping (_ type: String, _ fields: [String: Any]) -> Void, log: @escaping (String) -> Void) {
    self.emit = emit
    self.log = log
  }

  /// Foydalanuvchi ilovadan musiqani soatda qoldirganmi ("Soat dinamigi" kartasi).
  private var mediaOnWatch: Bool { UserDefaults.standard.bool(forKey: Self.mediaKey) }

  /// Yangi ulanish: holatni o'qiydi; javobda musiqa soatda yoqiq bo'lsa, `parse` uni o'chiradi.
  func onConnected() {
    mediaOffSent = false
    read()
  }

  func read() {
    send([0xBD, 0x02], op: "read")
  }

  /// [call] — qo'ng'iroqda soat orqali gaplashish, [media] — musiqa soat dinamigidan. Musiqa tanlovi saqlanadi.
  func set(call: Bool, media: Bool) {
    UserDefaults.standard.set(media, forKey: Self.mediaKey)
    mediaOffSent = true
    send([0xBD, 0x01, call ? 0x01 : 0x00, media ? 0x01 : 0x00, 0x01], op: "set")
  }

  private func send(_ head: [UInt8], op: String) {
    guard let target = WatchNotifyTap.writeTarget() else {
      log("[bt] yozish kanali topilmadi")
      emit("btInfo", ["op": op + "Failed"])
      return
    }
    guard WatchNotifyTap.listen("bt", on: target.peripheral, log: log, { [weak self] c in self?.handle(c) }) else {
      log("[bt] delegate topilmadi, javobni o'qib bo'lmaydi")
      emit("btInfo", ["op": op + "Failed"])
      return
    }
    WatchNotifyTap.write(target, head)
  }

  private func handle(_ characteristic: CBCharacteristic) {
    guard characteristic.uuid == WatchNotifyTap.notifyUUID, let data = characteristic.value, data.count >= 7 else {
      return
    }
    let b = [UInt8](data)
    guard b[0] == 0xBD else { return }
    DispatchQueue.main.async { [weak self] in self?.parse(b) }
  }

  private func parse(_ b: [UInt8]) {
    log("[bt] " + b.prefix(8).map { String(format: "%02x", $0) }.joined(separator: " "))
    let ok = b[2] == 1
    let op: String
    switch b[1] {
    case 0:
      emit("btInfo", ["op": "unsupported", "supported": false])
      return
    case 1:
      guard ok else {
        emit("btInfo", ["op": "setFailed"])
        return
      }
      op = "set"
    case 2:
      guard ok else {
        emit("btInfo", ["op": "readFailed"])
        return
      }
      op = "read"
    case 3:
      guard ok else { return }
      op = "report"
    default:
      return
    }
    let btOpen = b[4] == 1 || b[4] == 2
    let media = b[5] == 1
    emit("btInfo", [
      "op": op,
      "supported": true,
      "status": Self.statusNames[b[3]] ?? "UNKNOWN_\(b[3])",
      "btOpen": btOpen,
      "autoConnect": b[4] == 1,
      "media": media,
      "paired": b[6] == 1,
    ])
    // Bir ulanishda bir marta: foydalanuvchi soatning o'zida musiqani qayta yoqsa, unga qarshi kurashmaymiz.
    guard btOpen, media, !mediaOffSent, !mediaOnWatch else { return }
    mediaOffSent = true
    send([0xBD, 0x01, 0x01, 0x00, 0x01], op: "set")
  }
}
