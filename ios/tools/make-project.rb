#!/usr/bin/env ruby
# Writes ios/SunnyBarnFarm.xcodeproj from scratch.
#
# The project file is generated rather than edited by hand, so it can always be
# rebuilt and never drifts. It uses the `xcodeproj` gem, the library CocoaPods is
# built on. With CocoaPods installed from Homebrew:
#
#   GEM_PATH="$(brew --prefix cocoapods)/libexec" "$(brew --prefix ruby)/bin/ruby" ios/tools/make-project.rb
#
# Settings you may want to change live in the constants below; your signing team
# is NOT stored here (pick it once in Xcode, or pass DEVELOPMENT_TEAM to xcodebuild).
require 'fileutils'
require 'xcodeproj'

APP_NAME          = 'SunnyBarnFarm'
BUNDLE_ID         = 'com.matrixx.sunnybarnfarm'
MARKETING_VERSION = '1.0'
BUILD_NUMBER      = '1'
DEPLOYMENT_TARGET = '15.0'

ios_dir = File.expand_path('..', __dir__)
project_path = File.join(ios_dir, "#{APP_NAME}.xcodeproj")
FileUtils.rm_rf(project_path)

project = Xcodeproj::Project.new(project_path)
target = project.new_target(:application, APP_NAME, :ios, DEPLOYMENT_TARGET, nil, :swift)

# new_target links Foundation through a path inside one specific SDK version; Swift links
# what it imports by itself, so drop that reference instead of shipping a stale path.
target.frameworks_build_phase.files.to_a.each { |f| target.frameworks_build_phase.remove_build_file(f) }
project.frameworks_group.recursive_children.to_a.each(&:remove_from_project)
project.frameworks_group.remove_from_project

app_group = project.main_group.new_group(APP_NAME, APP_NAME)
sources = %w[AppDelegate.swift SceneDelegate.swift GameViewController.swift WebAssetHandler.swift WebShell.swift]
resources = %w[Assets.xcassets PrivacyInfo.xcprivacy Settings.bundle]
target.add_file_references(sources.map { |f| app_group.new_file(f) })
resource_refs = resources.map { |f| app_group.new_file(f) }
resource_refs.find { |r| r.path == 'PrivacyInfo.xcprivacy' }.last_known_file_type = 'text.xml'
target.add_resources(resource_refs)
app_group.new_file('Info.plist')

scripts_group = project.main_group.new_group('scripts', 'scripts')
scripts_group.new_file('copy-web.sh')

# The game itself: copied from the repository root into <app>/www on every build.
copy = target.new_shell_script_build_phase('Copy the game into the app')
copy.shell_path = '/bin/sh'
copy.shell_script = "\"${SRCROOT}/scripts/copy-web.sh\"\n"
copy.always_out_of_date = '1'
copy.show_env_vars_in_log = '0'

target.build_configurations.each do |config|
  s = config.build_settings
  s['PRODUCT_BUNDLE_IDENTIFIER'] = BUNDLE_ID
  s['PRODUCT_NAME'] = '$(TARGET_NAME)'
  s['MARKETING_VERSION'] = MARKETING_VERSION
  s['CURRENT_PROJECT_VERSION'] = BUILD_NUMBER
  s['INFOPLIST_FILE'] = "#{APP_NAME}/Info.plist"
  s['GENERATE_INFOPLIST_FILE'] = 'NO'
  s['IPHONEOS_DEPLOYMENT_TARGET'] = DEPLOYMENT_TARGET
  s['TARGETED_DEVICE_FAMILY'] = '1,2'
  s['SWIFT_VERSION'] = '5.0'
  s['ASSETCATALOG_COMPILER_APPICON_NAME'] = 'AppIcon'
  s['ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME'] = 'AccentColor'
  s['CODE_SIGN_STYLE'] = 'Automatic'
  s['DEVELOPMENT_TEAM'] = ''
  s['ENABLE_USER_SCRIPT_SANDBOXING'] = 'NO'     # the copy script reads the game from outside ios/
  s['LD_RUNPATH_SEARCH_PATHS'] = ['$(inherited)', '@executable_path/Frameworks']
  s['SUPPORTS_MACCATALYST'] = 'NO'
  s['SWIFT_EMIT_LOC_STRINGS'] = 'NO'
  s.delete('CLANG_ENABLE_OBJC_WEAK')            # the project-level YES is the one that should apply
  s.delete('CODE_SIGN_IDENTITY')
  s.delete('CODE_SIGN_IDENTITY[sdk=iphoneos*]')
end

project.build_configurations.each do |config|
  config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = DEPLOYMENT_TARGET
  config.build_settings['SWIFT_VERSION'] = '5.0'
end

project.root_object.attributes['BuildIndependentTargetsInParallel'] = '1'
project.predictabilize_uuids      # the same ids every run, so regenerating leaves no diff
project.save

# A shared scheme, so `xcodebuild -scheme SunnyBarnFarm` works on a fresh clone.
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target)
scheme.set_launch_target(target)
scheme.save_as(project_path, APP_NAME, true)

puts "Wrote #{project_path}"
