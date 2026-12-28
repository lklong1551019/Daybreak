import Foundation
import Security

/// Where the Google refresh token lives between launches.
protocol TokenStore: Sendable {
    func load() -> String?
    func save(_ token: String) -> Bool
    func delete()
}

/// The login keychain: encrypted, on this Mac only. The newer data protection keychain needs an Apple
/// team, which an app signed for one Mac does not have. macOS may ask once after an update, because
/// it sees a new build as another app.
struct KeychainTokenStore: TokenStore {
    let service: String

    func load() -> String? {
        var query = item
        query[kSecReturnData] = true
        query[kSecMatchLimit] = kSecMatchLimitOne
        var result: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess, let data = result as? Data
        else { return nil }
        return String(data: data, encoding: .utf8)
    }

    func save(_ token: String) -> Bool {
        delete()
        var attributes = item
        attributes[kSecAttrLabel] = "Daybreak - Google Drive"
        attributes[kSecValueData] = Data(token.utf8)
        return SecItemAdd(attributes as CFDictionary, nil) == errSecSuccess
    }

    func delete() {
        SecItemDelete(item as CFDictionary)
    }

    private var item: [CFString: Any] {
        [kSecClass: kSecClassGenericPassword, kSecAttrService: service, kSecAttrAccount: "refresh-token"]
    }
}
