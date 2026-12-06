import SwiftUI

@main
struct ZikirmatikApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate

    var body: some Scene {
        WindowGroup {
            WebContainerView()
                .ignoresSafeArea()
                .preferredColorScheme(.dark)
        }
    }
}
