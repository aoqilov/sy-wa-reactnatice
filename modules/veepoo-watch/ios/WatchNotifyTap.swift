import CoreBluetooth
import Foundation
import ObjectiveC
import VeepooBleSDK

/**
 * SDK'da API bo'lmagan buyruqlar uchun soat bilan xom kadr almashish (CuffBpChannel — nasosli bosim,
 * BtAudioChannel — soatning klassik Bluetooth kalitlari).
 *
 * - Yozish: kadr SDK ulagan `CBPeripheral` ning `F0080003` xususiyatiga to'g'ridan-to'g'ri yoziladi (20 bayt).
 * - O'qish: SDK'ning `CBPeripheralDelegate` sinfidagi `peripheral:didUpdateValueForCharacteristic:error:` metodiga
 *   ObjC runtime orqali "quloq" ulanadi: avval ro'yxatdagi tinglovchilar kadrni ko'radi, keyin SDK'ning o'z metodi
 *   o'zgarishsiz chaqiriladi. Sinf bir marta o'raladi; tinglovchilar nomi bilan almashtiriladi.
 */
enum WatchNotifyTap {
  static let serviceUUID = CBUUID(string: "F0080001-0451-4000-B000-000000000000")
  static let notifyUUID = CBUUID(string: "F0080002-0451-4000-B000-000000000000")
  static let writeUUID = CBUUID(string: "F0080003-0451-4000-B000-000000000000")

  typealias Target = (peripheral: CBPeripheral, characteristic: CBCharacteristic)

  private static var listeners: [String: (CBCharacteristic) -> Void] = [:]
  private static var hookedClasses = Set<ObjectIdentifier>()
  private static let selector = NSSelectorFromString("peripheral:didUpdateValueForCharacteristic:error:")

  /// Yozish xususiyati. Soat ulanmagan yoki xizmat topilmasa — nil.
  static func writeTarget() -> Target? {
    guard
      let peripheral = VPBleCentralManage.sharedBleManager()?.peripheralModel?.peripheral,
      peripheral.state == .connected,
      let service = peripheral.services?.first(where: { $0.uuid == serviceUUID }),
      let characteristic = service.characteristics?.first(where: { $0.uuid == writeUUID })
    else { return nil }
    return (peripheral: peripheral, characteristic: characteristic)
  }

  /// 20 baytli kadr: boshida [head], qolgani nol.
  static func write(_ target: Target, _ head: [UInt8]) {
    var frame = [UInt8](repeating: 0, count: 20)
    frame.replaceSubrange(0..<head.count, with: head)
    // synapse-soat: writeNoResponse. Xususiyat buni qo'llamasa, javobli yozish.
    let type: CBCharacteristicWriteType =
      target.characteristic.properties.contains(.writeWithoutResponse) ? .withoutResponse : .withResponse
    target.peripheral.writeValue(Data(frame), for: target.characteristic, type: type)
  }

  /// [key] nomli tinglovchini o'rnatadi (shu nomdagi eskisining o'rniga). Delegate topilmasa — false.
  static func listen(
    _ key: String,
    on peripheral: CBPeripheral,
    log: (String) -> Void,
    _ handler: @escaping (CBCharacteristic) -> Void
  ) -> Bool {
    listeners[key] = handler
    guard let delegate = peripheral.delegate, let cls: AnyClass = object_getClass(delegate) else { return false }
    let classKey = ObjectIdentifier(cls)
    if hookedClasses.contains(classKey) { return true }
    let sel = WatchNotifyTap.selector
    guard let method = class_getInstanceMethod(cls, sel) else { return false }

    typealias Original = @convention(c) (AnyObject, Selector, CBPeripheral, CBCharacteristic, NSError?) -> Void
    let original = unsafeBitCast(method_getImplementation(method), to: Original.self)
    let tap: @convention(block) (AnyObject, CBPeripheral, CBCharacteristic, NSError?) -> Void = {
      object, peripheral, characteristic, error in
      if error == nil {
        for handler in Array(WatchNotifyTap.listeners.values) { handler(characteristic) }
      }
      original(object, sel, peripheral, characteristic, error)
    }
    // Metod ota sinfda bo'lsa, class_replaceMethod uni shu sinfga qo'shadi; `original` ota sinfnikini chaqiradi.
    class_replaceMethod(cls, sel, imp_implementationWithBlock(tap), method_getTypeEncoding(method))
    hookedClasses.insert(classKey)
    log("[tap] quloq ulandi: \(NSStringFromClass(cls))")
    return true
  }
}
