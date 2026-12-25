# Keep Capacitor core & custom plugins
-keep class com.getcapacitor.** { *; }
-keep class com.edai.app.** { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod <methods>;
}

# Keep SQLCipher / @capacitor-community/sqlite native bindings
-keep class net.sqlcipher.** { *; }
-keep class net.zetetic.** { *; }
-keep class com.getcapacitor.community.database.sqlite.** { *; }
