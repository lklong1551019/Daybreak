import AppKit
import Domain
import SwiftUI

struct SignInScreen: View {
    @Environment(Paper.self) private var paper

    var body: some View {
        VStack(spacing: 16) {
            Image(nsImage: NSApplication.shared.applicationIconImage)
                .resizable()
                .frame(width: 96, height: 96)
                .accessibilityHidden(true)
            Text("Bản Tin Sáng").font(Theme.nameplate).accessibilityAddTraits(.isHeader)
            Text("Số báo nằm trong Google Drive của bạn. App chỉ xem được file do Daybreak tạo.")
                .foregroundStyle(.secondary)
            Button("Đăng nhập bằng Google") { Task { await paper.signIn() } }
                .buttonStyle(.borderedProminent)
                .controlSize(.large)
                .disabled(paper.isSigningIn)
            if let error = paper.signInError {
                Text(text(error)).foregroundStyle(.secondary)
            }
        }
        .font(Theme.body)
        .multilineTextAlignment(.center)
        .padding(32)
        .frame(maxWidth: 520, maxHeight: .infinity)
        .frame(maxWidth: .infinity)
    }

    private func text(_ error: SignInError) -> String {
        switch error {
        case .notConfigured: "Bản build này chưa có Google client. Xem docs/SETUP.md, mục macOS app."
        case .offline: "Không có mạng. Thử lại khi có mạng."
        case .failed: "Chưa đăng nhập được. Hãy thử lại và chọn ô cho phép dùng Google Drive."
        case .cancelled: ""
        }
    }
}
