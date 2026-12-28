import AppKit
import Domain
import SwiftUI

/// The update window: whether a newer build exists, what changed, and how to install it.
public struct UpdateView: View {
    public static let windowID = "updates"

    private let model: UpdateModel

    public init(model: UpdateModel) {
        self.model = model
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            header
            if case .available(let releases) = model.state {
                InstallCommand()
                ScrollView {
                    VStack(alignment: .leading, spacing: 20) {
                        ForEach(releases) { ReleaseNotes(release: $0) }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .frame(height: 240)
            }
            HStack {
                Spacer()
                Button("Kiểm tra lại") { Task { await model.check() } }
                    .disabled(model.state == .checking)
            }
        }
        .padding(24)
        .frame(width: 520)
        .fixedSize(horizontal: false, vertical: true)
        .task { if model.state == .idle { await model.check() } }
    }

    private var header: some View {
        HStack(spacing: 16) {
            Image(nsImage: NSApplication.shared.applicationIconImage)
                .resizable()
                .frame(width: 56, height: 56)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 4) {
                Text(headline).font(.system(.title3, design: .serif, weight: .bold))
                Text("Máy này đang chạy bản \(model.version) (\(String(model.code))).")
                    .foregroundStyle(.secondary)
            }
        }
    }

    private var headline: String {
        switch model.state {
        case .idle, .checking: "Đang kiểm tra bản mới..."
        case .upToDate: "Bạn đang dùng bản mới nhất"
        case .available(let releases): "Có bản \(releases.first?.version ?? "mới")"
        case .failed: "Chưa kiểm tra được bản mới"
        }
    }
}

private struct InstallCommand: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Mở Terminal trong thư mục Daybreak rồi chạy:")
            HStack {
                Text(UpdateModel.installCommand).monospaced().textSelection(.enabled)
                Spacer()
                Button("Copy") {
                    NSPasteboard.general.clearContents()
                    NSPasteboard.general.setString(UpdateModel.installCommand, forType: .string)
                }
            }
            .padding(10)
            .background(.quaternary, in: .rect(cornerRadius: 8))
        }
    }
}

private struct ReleaseNotes: View {
    let release: Release

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("\(release.version)  \(Text(release.date).foregroundStyle(.secondary))").font(.headline)
            section("Mới", release.new)
            section("Đã sửa", release.fixed)
            section("Cải thiện", release.improved)
        }
    }

    @ViewBuilder
    private func section(_ title: String, _ notes: [String]) -> some View {
        if !notes.isEmpty {
            Text(title).font(.subheadline.bold()).foregroundStyle(.tint)
            ForEach(notes, id: \.self) { Text($0).fixedSize(horizontal: false, vertical: true) }
        }
    }
}
