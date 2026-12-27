package oath.build

import javax.inject.Inject
import org.gradle.api.DefaultTask
import org.gradle.api.GradleException
import org.gradle.api.file.DirectoryProperty
import org.gradle.api.file.FileSystemOperations
import org.gradle.api.provider.Property
import org.gradle.api.tasks.Input
import org.gradle.api.tasks.InputDirectory
import org.gradle.api.tasks.OutputDirectory
import org.gradle.api.tasks.PathSensitive
import org.gradle.api.tasks.PathSensitivity
import org.gradle.api.tasks.TaskAction
import org.gradle.work.DisableCachingByDefault

/** The game goes into the app as it is, in assets/web. Not the service worker: in the app everything is already on the phone. */
@DisableCachingByDefault(because = "it only copies")
abstract class CopyWeb : DefaultTask() {
    @get:InputDirectory @get:PathSensitive(PathSensitivity.RELATIVE) abstract val from: DirectoryProperty
    @get:OutputDirectory abstract val into: DirectoryProperty
    @get:Inject abstract val files: FileSystemOperations

    @TaskAction fun copy() {
        if (!from.file("index.html").get().asFile.isFile) throw GradleException("Il gioco non c'è: manca ${from.get().asFile}/index.html.")
        files.sync { from(this@CopyWeb.from) { into("web"); exclude("sw.js", "**/.*") }; into(this@CopyWeb.into) }
    }
}

/** Stops a build for the store that still has empty ids, ids of a test, or a package name of an example. */
@DisableCachingByDefault(because = "it only looks")
abstract class CheckIds : DefaultTask() {
    @get:Input abstract val pack: Property<String>
    @get:Input abstract val app: Property<String>
    @get:Input abstract val inter: Property<String>
    @get:Input abstract val reward: Property<String>
    @get:Input abstract val banner: Property<String>

    @TaskAction fun look() {
        val wrong = problems(pack.get(), AdIds(app.get(), inter.get(), reward.get(), banner.get()))
        if (wrong.isNotEmpty()) throw GradleException(wrong.joinToString("\n", "La versione da negozio non si compila ancora:\n", "\nCome si fa: android/README.md, «Dove va ogni cosa tua».") { "  - $it" })
    }
}
