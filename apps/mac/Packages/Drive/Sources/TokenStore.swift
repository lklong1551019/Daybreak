import Foundation
import Security

/// Where the Google refresh token lives between launches.
protocol TokenStore: Sendable {
    func load() -> String?
    func save(_ token: String) -> Bool
    func delete()
}

/// The login keychain: encrypted, on this Mac only. The newer data protection keychain needs an Apple
/// profile, which an app built for one Mac does not have. Only the build that made an item may delete it,
/// but any build may write over it, so an updated app does that.
struct KeychainTokenStore: TokenStore {
    private static let signedOut = "signed-out"

    let service: String

    func load() -> String? {
        var query = item
        query[kSecReturnData] = true
        query[kSecMatchLimit] = kSecMatchLimitOne
        var result: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess, let data = result as? Data
        else { return nil }
        let token = String(data: data, encoding: .utf8)
        return token == Self.signedOut ? nil : token
    }

    func save(_ token: String) -> Bool {
        let value = [kSecValueData: Data(token.utf8)]
        let status = SecItemUpdate(item as CFDictionary, value as CFDictionary)
        guard status == errSecItemNotFound else { return status == errSecSuccess }
        let label = [kSecAttrLabel: "Daybreak - Google Drive"] as [CFString: Any]
        let new = item.merging(label) { $1 }.merging(value) { $1 }
        return SecItemAdd(new as CFDictionary, nil) == errSecSuccess
    }

    func delete() {
        let status = SecItemDelete(item as CFDictionary)
        if status != errSecSuccess, status != errSecItemNotFound { _ = save(Self.signedOut) }
    }

    private var item: [CFString: Any] {
        [kSecClass: kSecClassGenericPassword, kSecAttrService: service, kSecAttrAccount: "refresh-token"]
    }
}
