import UIKit
import Capacitor

@objc(EdaiBridgeViewController)
public class EdaiBridgeViewController: CAPBridgeViewController {
    public static var currentStatusBarStyle: UIStatusBarStyle = .lightContent

    public override var preferredStatusBarStyle: UIStatusBarStyle {
        return EdaiBridgeViewController.currentStatusBarStyle
    }

    public override func capacitorDidLoad() {
        bridge?.registerPluginInstance(HealthKitBridgePlugin())
        bridge?.registerPluginInstance(WorkoutServicePlugin())
        bridge?.registerPluginInstance(SystemBarThemePlugin())
    }
}
