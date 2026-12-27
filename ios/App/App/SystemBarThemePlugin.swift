import UIKit
import Capacitor

@objc(SystemBarThemePlugin)
public class SystemBarThemePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SystemBarThemePlugin"
    public let jsName = "SystemBarTheme"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setStyle", returnType: CAPPluginReturnPromise)
    ]

    @objc func setStyle(_ call: CAPPluginCall) {
        let mode = call.getString("mode") ?? "dark"
        let isLight = (mode == "light")
        let bgColor = isLight
            ? UIColor(red: 244.0 / 255.0, green: 244.0 / 255.0, blue: 245.0 / 255.0, alpha: 1.0)
            : UIColor(red: 9.0 / 255.0, green: 9.0 / 255.0, blue: 11.0 / 255.0, alpha: 1.0)

        DispatchQueue.main.async { [weak self] in
            EdaiBridgeViewController.currentStatusBarStyle = isLight ? .darkContent : .lightContent
            if let vc = self?.bridge?.viewController {
                vc.view.backgroundColor = bgColor
                vc.setNeedsStatusBarAppearanceUpdate()
            }
            self?.bridge?.webView?.backgroundColor = bgColor
            self?.bridge?.webView?.scrollView.backgroundColor = bgColor
            call.resolve()
        }
    }
}
