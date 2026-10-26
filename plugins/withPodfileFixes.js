const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const MARKER = '# withPodfileFixes';

// GoogleSignIn (pulled in by @clerk/expo) depends on AppCheckCore, a Swift pod
// whose deps don't define modules. Enable modular headers for just those deps.
const MODULAR_HEADER_PODS = ['GoogleUtilities', 'RecaptchaInterop'];

// Xcode 27 rejects pod targets below iOS 15.0, and several Google pods still
// declare 9.0-13.4. Raise any pod target below the app's minimum.
const MIN_DEPLOYMENT_TARGET = '15.1';

module.exports = function withPodfileFixes(config) {
  return withDangerousMod(config, [
    'ios',
    (config) => {
      const podfilePath = path.join(config.modRequest.platformProjectRoot, 'Podfile');
      let podfile = fs.readFileSync(podfilePath, 'utf8');

      if (!podfile.includes(MARKER)) {
        const pods = MODULAR_HEADER_PODS.map(
          (pod) => `  pod '${pod}', :modular_headers => true`
        ).join('\n');
        podfile = podfile.replace(/(\n\s*use_expo_modules!\n)/, `$1\n  ${MARKER}\n${pods}\n`);

        podfile = podfile.replace(
          /(\n\s*post_install do \|installer\|\n)/,
          `$1    ${MARKER}
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |build_config|
        current = build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if current.nil? || Gem::Version.new(current) < Gem::Version.new('${MIN_DEPLOYMENT_TARGET}')
          build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${MIN_DEPLOYMENT_TARGET}'
        end
      end
    end
`
        );

        fs.writeFileSync(podfilePath, podfile);
      }

      return config;
    },
  ]);
};
