# Writes ios/UltimoGong.xcodeproj from scratch. Only needed after adding or removing Swift files.
#   gem install xcodeproj && ruby tools/make_xcodeproj.rb
require 'xcodeproj'

root = File.expand_path('../ios', __dir__)
path = File.join(root, 'UltimoGong.xcodeproj')
FileUtils.rm_rf(path)
project = Xcodeproj::Project.new(path, false, 56)
project.root_object.development_region = 'it'
project.root_object.known_regions = %w[it Base]
target = project.new_target(:application, 'UltimoGong', :ios, '17.0', nil, :swift)

# Swift links the system frameworks by itself; a reference would tie the project to one SDK.
target.frameworks_build_phase.files.to_a.each(&:remove_from_project)
project.frameworks_group.recursive_children.each(&:remove_from_project)
project.frameworks_group.remove_from_project

app = project.main_group.new_group('UltimoGong', 'UltimoGong')
Dir.children(File.join(root, 'UltimoGong')).sort.each do |name|
  file = app.new_reference(name)
  file.last_known_file_type = 'text.xml' if name.end_with?('.xcprivacy')
  case File.extname(name)
  when '.swift' then target.source_build_phase.add_file_reference(file)
  when '.xcassets', '.xcprivacy' then target.resources_build_phase.add_file_reference(file)
  end
end
# A folder reference: the whole game is copied as it is, new files included.
web = project.main_group.new_reference('../web')
web.name = 'web'
web.last_known_file_type = 'folder'
target.resources_build_phase.add_file_reference(web)

project.build_configurations.each do |c|
  c.build_settings['SWIFT_VERSION'] = '5.0'
  c.build_settings['CLANG_ENABLE_MODULES'] = 'YES'
  c.build_settings['ENABLE_USER_SCRIPT_SANDBOXING'] = 'YES'
end
target.build_configurations.each do |c|
  c.build_settings.merge!(
    'PRODUCT_NAME' => 'UltimoGong',
    'PRODUCT_BUNDLE_IDENTIFIER' => 'com.example.ultimogong',
    'INFOPLIST_FILE' => 'UltimoGong/Info.plist',
    'GENERATE_INFOPLIST_FILE' => 'NO',
    'MARKETING_VERSION' => '1.0',
    'CURRENT_PROJECT_VERSION' => '1',
    'IPHONEOS_DEPLOYMENT_TARGET' => '17.0',
    'TARGETED_DEVICE_FAMILY' => '1,2',
    'CODE_SIGN_STYLE' => 'Automatic',
    'DEVELOPMENT_TEAM' => '',
    'ASSETCATALOG_COMPILER_APPICON_NAME' => 'AppIcon',
    'ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME' => 'AccentColor',
    'LD_RUNPATH_SEARCH_PATHS' => ['$(inherited)', '@executable_path/Frameworks'],
    'SWIFT_VERSION' => '5.0'
  )
end
project.save

scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target)
scheme.set_launch_target(target)
scheme.save_as(path, 'UltimoGong', true)
puts "#{target.source_build_phase.files.size} sources, #{target.resources_build_phase.files.size} resources"
