const fs = require('fs');
const path = require('path');
const { withDangerousMod, withInfoPlist } = require('expo/config-plugins');

// iOS 27 terminates apps that haven't adopted the UIScene lifecycle. Expo SDK 54
// still creates its window and starts React Native in the AppDelegate, and
// expo-dev-launcher expects that window to exist when launching finishes. So the
// AppDelegate keeps doing that; this SceneDelegate only attaches the window to
// the scene once it connects and forwards URLs and user activities back.
const MARKER = '// withSceneLifecycle';

const SCENE_DELEGATE = `
${MARKER}
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  private var appDelegate: AppDelegate? {
    UIApplication.shared.delegate as? AppDelegate
  }

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene, let appDelegate else { return }

    let window = appDelegate.window ?? UIWindow(windowScene: windowScene)
    window.windowScene = windowScene
    window.frame = windowScene.coordinateSpace.bounds
    window.makeKeyAndVisible()
    self.window = window
    appDelegate.window = window

    // React Native read the appearance before this window had a scene, so it
    // assumed light mode. Re-send it now and whenever the user changes it.
    Self.postAppearance(window.traitCollection)
    windowScene.registerForTraitChanges([UITraitUserInterfaceStyle.self]) { (scene: UIWindowScene, _: UITraitCollection) in
      SceneDelegate.postAppearance(scene.traitCollection)
    }

    for context in connectionOptions.urlContexts {
      _ = appDelegate.application(UIApplication.shared, open: context.url, options: [:])
    }
    for activity in connectionOptions.userActivities {
      _ = appDelegate.application(UIApplication.shared, continue: activity, restorationHandler: { _ in })
    }
  }

  static func postAppearance(_ traits: UITraitCollection) {
    NotificationCenter.default.post(
      name: NSNotification.Name("RCTUserInterfaceStyleDidChangeNotification"),
      object: nil,
      userInfo: ["traitCollection": traits])
  }

  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    for context in URLContexts {
      _ = appDelegate?.application(UIApplication.shared, open: context.url, options: [:])
    }
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    _ = appDelegate?.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
  }
}
`;

module.exports = function withSceneLifecycle(config) {
  config = withInfoPlist(config, (config) => {
    config.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
          },
        ],
      },
    };
    return config;
  });

  return withDangerousMod(config, [
    'ios',
    (config) => {
      const appDelegatePath = path.join(
        config.modRequest.platformProjectRoot,
        config.modRequest.projectName,
        'AppDelegate.swift'
      );
      const source = fs.readFileSync(appDelegatePath, 'utf8');
      if (!source.includes(MARKER)) {
        fs.writeFileSync(appDelegatePath, source + SCENE_DELEGATE);
      }
      return config;
    },
  ]);
};
