# Aggiunge al progetto Xcode (creato da Capacitor) il target del widget e lo mette dentro l'app.
# Si lancia da ios-app/ su un Mac: ruby widget/aggiungi-widget.rb VERSIONE BUILD
require 'xcodeproj'
require 'fileutils'

versione, build = ARGV[0] || '1.0', ARGV[1] || '1'
cartella = 'ios/App/PalestraWidget'
FileUtils.mkdir_p(cartella)
%w[PalestraWidget.swift RecuperoAttivita.swift RecuperoVista.swift Info.plist].each { |f| FileUtils.cp("widget/#{f}", cartella) }
FileUtils.cp('widget/RecuperoPlugin.swift', 'ios/App/App')

proj = Xcodeproj::Project.open('ios/App/App.xcodeproj')
app = proj.targets.find { |t| t.name == 'App' } or abort 'target App non trovato'
abort 'widget già presente' if proj.targets.any? { |t| t.name == 'PalestraWidget' }
id_app = app.build_configurations.first.build_settings['PRODUCT_BUNDLE_IDENTIFIER']

w = proj.new_target(:app_extension, 'PalestraWidget', :ios, '17.0', nil, :swift)
gruppo = proj.main_group.new_group('PalestraWidget', 'PalestraWidget')
attributi = gruppo.new_file('RecuperoAttivita.swift')
w.add_file_references([gruppo.new_file('PalestraWidget.swift'), gruppo.new_file('RecuperoVista.swift'), attributi])
gruppo.new_file('Info.plist')
%w[WidgetKit SwiftUI AppIntents ActivityKit].each { |f| w.add_system_framework(f) }

# Live Activity del recupero: l'app la avvia (RecuperoPlugin) e il widget la disegna; i dati in comune stanno in RecuperoAttivita.swift
gruppo_app = proj.main_group.children.find { |g| g.respond_to?(:path) && g.path == 'App' } or abort 'gruppo App non trovato'
app.add_file_references([gruppo_app.new_file('RecuperoPlugin.swift'), attributi])
app.add_system_framework('ActivityKit')
app.build_configurations.each { |c| c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '16.2' }

w.build_configurations.each do |c|
  b = c.build_settings
  b['PRODUCT_BUNDLE_IDENTIFIER'] = "#{id_app}.widget"
  b['PRODUCT_NAME'] = '$(TARGET_NAME)'
  b['INFOPLIST_FILE'] = 'PalestraWidget/Info.plist'
  b['GENERATE_INFOPLIST_FILE'] = 'NO'
  b['SWIFT_VERSION'] = '5.0'
  b['IPHONEOS_DEPLOYMENT_TARGET'] = '17.0'
  b['TARGETED_DEVICE_FAMILY'] = '1,2'
  b['MARKETING_VERSION'] = versione
  b['CURRENT_PROJECT_VERSION'] = build
  b['SKIP_INSTALL'] = 'YES'
  b['APPLICATION_EXTENSION_API_ONLY'] = 'YES'
  b['LD_RUNPATH_SEARCH_PATHS'] = ['$(inherited)', '@executable_path/Frameworks', '@executable_path/../../Frameworks']
  b['CODE_SIGN_STYLE'] = 'Automatic'
end

# il widget va dentro l'app (cartella PlugIns) e si compila prima dell'app
app.add_dependency(w)
fase = app.new_copy_files_build_phase('Embed Foundation Extensions')
fase.symbol_dst_subfolder_spec = :plug_ins
file = fase.add_file_reference(w.product_reference, true)
file.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }

proj.save
puts "Widget aggiunto: #{id_app}.widget"
