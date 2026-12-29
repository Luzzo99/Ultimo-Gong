# Writes ios/UltimoGong.xcodeproj from scratch. Only needed after adding or removing Swift files.
#   gem install xcodeproj && ruby tools/make_xcodeproj.rb
# PACKAGES=no leaves Google's libraries out: the app is the same without adverts, consent and statistics, and says so to the page. Good for trying it, not for the shop.
require 'fileutils'
require 'xcodeproj'

root = File.expand_path('../ios', __dir__)
path = File.join(root, 'UltimoGong.xcodeproj')
packages = ENV['PACKAGES'] != 'no'
FileUtils.rm_rf(path)
project = Xcodeproj::Project.new(path, false, 56)
project.root_object.development_region = 'it'
project.root_object.known_regions = %w[it Base]
target = project.new_target(:application, 'UltimoGong', :ios, '17.0', nil, :swift)
unit = project.new_target(:unit_test_bundle, 'UltimoGongTests', :ios, '17.0', nil, :swift)
ui = project.new_target(:ui_test_bundle, 'UltimoGongUITests', :ios, '17.0', nil, :swift)
[unit, ui].each { |t| t.add_dependency(target) }

# Swift links the system frameworks by itself; a reference would tie the project to one SDK.
[target, unit, ui].each { |t| t.frameworks_build_phase.files.to_a.each(&:remove_from_project) }
project.frameworks_group.recursive_children.each(&:remove_from_project)
project.frameworks_group.remove_from_project

{ 'UltimoGong' => target, 'UltimoGongTests' => unit, 'UltimoGongUITests' => ui }.each do |folder, owner|
  group = project.main_group.new_group(folder, folder)
  Dir.children(File.join(root, folder)).sort.each do |name|
    next if name.start_with?('.') || name == 'GoogleService-Info.plist' # not in the repository: see Config/firebase.sh
    file = group.new_reference(name)
    file.last_known_file_type = 'text.xml' if name.end_with?('.xcprivacy')
    case File.extname(name)
    when '.swift' then owner.source_build_phase.add_file_reference(file)
    when '.xcassets', '.xcprivacy' then owner.resources_build_phase.add_file_reference(file)
    end
  end
end
# A folder reference: the whole game is copied as it is, new files included.
web = project.main_group.new_reference('../web')
web.name = 'web'
web.last_known_file_type = 'folder'
target.resources_build_phase.add_file_reference(web)
# The till of a pretended App Store: for running from Xcode and for the tests, never inside the app.
till = project.main_group.new_reference('OathOfTheRing.storekit')
till.last_known_file_type = 'text.json'
unit.resources_build_phase.add_file_reference(till)

# Everything that only the owner knows is in Config, and nowhere else in the project.
config = project.main_group.new_group('Config', 'Config')
file = %w[App.xcconfig Debug.xcconfig Release.xcconfig release-check.sh firebase.sh].to_h { |name| [name, config.new_reference(name)] }
check = target.new_shell_script_build_phase('Identificativi')
check.shell_script = '/bin/bash "$SRCROOT/Config/release-check.sh"'
check.input_paths = ['$(SRCROOT)/Config/release-check.sh']
target.build_phases.move(check, 0)
firebase = target.new_shell_script_build_phase('Firebase')
firebase.shell_script = '/bin/bash "$SRCROOT/Config/firebase.sh"'
firebase.input_paths = ['$(SRCROOT)/Config/firebase.sh', '$(SRCROOT)/UltimoGong/GoogleService-Info.plist']
firebase.output_paths = ['$(TARGET_BUILD_DIR)/$(UNLOCALIZED_RESOURCES_FOLDER_PATH)/GoogleService-Info.plist']
[check, firebase].each { |phase| phase.always_out_of_date = '1' }

# [address, first version, products]. The one of the adverts brings the consent form along.
LIBRARIES = [
  ['https://github.com/googleads/swift-package-manager-google-mobile-ads.git', '13.13.0', %w[GoogleMobileAds]],
  ['https://github.com/firebase/firebase-ios-sdk.git', '13.3.0', %w[FirebaseAnalyticsCore FirebaseCore]],
].freeze
(packages ? LIBRARIES : []).each do |url, version, products|
  package = project.new(Xcodeproj::Project::Object::XCRemoteSwiftPackageReference)
  package.repositoryURL = url
  package.requirement = { 'kind' => 'upToNextMajorVersion', 'minimumVersion' => version }
  project.root_object.package_references << package
  products.each do |name|
    product = project.new(Xcodeproj::Project::Object::XCSwiftPackageProductDependency)
    product.product_name = name
    product.package = package
    target.package_product_dependencies << product
    linked = project.new(Xcodeproj::Project::Object::PBXBuildFile)
    linked.product_ref = product
    target.frameworks_build_phase.files << linked
  end
end

project.build_configurations.each do |c|
  c.base_configuration_reference = file["#{c.name}.xcconfig"]
  c.build_settings['SWIFT_VERSION'] = '5.0'
  c.build_settings['CLANG_ENABLE_MODULES'] = 'YES'
  c.build_settings['ENABLE_USER_SCRIPT_SANDBOXING'] = 'YES'
  c.build_settings['OATH_SDKS'] = packages ? 'YES' : 'NO' # read by Config/release-check.sh
end
target.build_configurations.each do |c|
  c.build_settings.merge!(
    'PRODUCT_NAME' => 'UltimoGong',
    'PRODUCT_BUNDLE_IDENTIFIER' => '$(OATH_BUNDLE_ID)',
    'INFOPLIST_FILE' => 'UltimoGong/Info.plist',
    'GENERATE_INFOPLIST_FILE' => 'NO',
    'IPHONEOS_DEPLOYMENT_TARGET' => '17.0',
    'TARGETED_DEVICE_FAMILY' => '1,2',
    'CODE_SIGN_STYLE' => 'Automatic',
    'ASSETCATALOG_COMPILER_APPICON_NAME' => 'AppIcon',
    'ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME' => 'AccentColor',
    'LD_RUNPATH_SEARCH_PATHS' => ['$(inherited)', '@executable_path/Frameworks'],
    'SWIFT_VERSION' => '5.0'
  )
  c.build_settings['OTHER_LDFLAGS'] = ['$(inherited)', '-ObjC'] if packages # Google's libraries add methods to classes of the system
end
{ unit => 'tests', ui => 'uitests' }.each do |t, name|
  t.build_configurations.each do |c|
    c.build_settings.merge!(
      'PRODUCT_NAME' => '$(TARGET_NAME)',
      'PRODUCT_BUNDLE_IDENTIFIER' => "$(OATH_BUNDLE_ID).#{name}",
      'GENERATE_INFOPLIST_FILE' => 'YES',
      'IPHONEOS_DEPLOYMENT_TARGET' => '17.0',
      'TARGETED_DEVICE_FAMILY' => '1,2',
      'CODE_SIGN_STYLE' => 'Automatic',
      'LD_RUNPATH_SEARCH_PATHS' => ['$(inherited)', '@executable_path/Frameworks', '@loader_path/Frameworks'],
      'SWIFT_VERSION' => '5.0'
    )
    # The first ones run inside the app, the others outside it, with its buttons.
    if t == unit
      c.build_settings['TEST_HOST'] = '$(BUILT_PRODUCTS_DIR)/UltimoGong.app/UltimoGong'
      c.build_settings['BUNDLE_LOADER'] = '$(TEST_HOST)'
    else
      c.build_settings['TEST_TARGET_NAME'] = 'UltimoGong'
    end
  end
end
2.times { project.predictabilize_uuids } # the same files always give the same project; twice, because the first names are made from random ones
project.root_object.attributes['TargetAttributes'] = [unit, ui].to_h { |t| [t.uuid, { 'TestTargetID' => target.uuid }] }
project.save

scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target)
[unit, ui].each { |t| scheme.add_test_target(t) }
# While a test looks at the app from outside, Xcode by itself films the screen. On a Mac that draws with its processor the film took more than the page did, and two tests have run out of time: it is switched off («Automatic Screen Capture: Off» in Xcode), and what the tests photograph themselves stays.
scheme.test_action.xml_element.add_attributes('systemAttachmentLifetime' => 'keepNever', 'preferredScreenCaptureFormat' => 'screenshots')
scheme.set_launch_target(target)
scheme.launch_action.xml_element.add_element('StoreKitConfigurationFileReference', 'identifier' => '../../OathOfTheRing.storekit')
scheme.save_as(path, 'UltimoGong', true)
puts "#{target.source_build_phase.files.size} sources, #{target.resources_build_phase.files.size} resources, " \
     "#{unit.source_build_phase.files.size} + #{ui.source_build_phase.files.size} tests, #{packages ? LIBRARIES.size : 'no'} libraries"
