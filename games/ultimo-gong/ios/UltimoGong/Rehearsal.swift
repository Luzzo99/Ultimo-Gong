#if DEBUG
import os
import UIKit
import WebKit

/// The app moved from outside, by UltimoGongUITests: all of it stays out of a build for the shop.
/// A test asks for a step with a word to the whole phone, «oath.do.fight». Here the page is asked, again and again, whether it is there; when the page says yes, with pictures
/// drawn since then in the size and the shape that the glass has now, the answer goes out: «oath.done.fight». Nothing is ever answered because some time has gone by.
/// Why so, and not with the fingers of XCTest: before it touches anything XCTest reads the window, and a page that draws all the time does not let itself be read.
@MainActor
final class Rehearsal {
    static let steps = ["title", "menu", "career", "shop", "fight", "edges", "punches", "lay", "lying", "stand", "standing", "mend", "pause", "fall", "fallen", "told", "faults", "stop", "still", "go", "back"]

    /// Whether a test is there that asks. It gets the light picture too (GameViewController.light); without this word nothing of this file does anything.
    static let asked = ProcessInfo.processInfo.environment["OATH_LIGHT"] != nil
    /// The career to play with. Only the test that plays gives one.
    static let career = ProcessInfo.processInfo.environment["OATH_CAREER"]
    /// Where the lines go too, besides the log of the phone: in a simulator an app can write on the disk of the Mac.
    private static let paper = ProcessInfo.processInfo.environment["OATH_NOTES"]

    /// The two steps that are of the app and not of the page: its window is laid down, or stood up, and from the window onwards all goes as when somebody turns the phone. XCTest can turn the whole phone, but on a Mac without a
    /// graphics card that request has not come back for half an hour, and there no limit of ours reaches it: this one is only asked for, and one can stop waiting.
    private static let turns: [String: UIInterfaceOrientationMask] = ["lay": .landscapeRight, "stand": .portrait]

    private static weak var on: Rehearsal?
    private weak var web: WKWebView?
    private let say: (String) -> Void
    /// The step that is going on, and what is still missing for it.
    private var step = ""
    private var missing = ""
    private var number = 0
    private var work: Task<Void, Never>?
    /// When the window was last asked to turn, since when it has the shape that was asked for, and what the phone had against it.
    private var asking = Date.distantPast
    private var shaped: Date?
    private var refusal = ""
    /// Which page has answered the first time: another one means that it has started again. Only «back», «pause» and «fallen» take it as it is, and go on with it.
    private var page = ""
    /// How many times since then the phone itself has stopped the page. One that has started again without that has done it by itself: the game does so when its graphics have been taken away and given back.
    var stopped = 0

    /// A phone of its own: the career that the test gives in a new folder, a drawer that is not the keychain. Whoever has played on this phone finds his things as he left them.
    static func shell() -> Shell? {
        guard let career else { return nil }
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent("rehearsal-\(UUID().uuidString)")
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let saves = SaveStore(folder: folder)
        saves.store(career)
        return Shell(saves: saves, vault: Vault(Pocket()))
    }

    /// say: a word to the whole phone, GameViewController.call.
    init(_ web: WKWebView, say: @escaping (String) -> Void) {
        self.web = web
        self.say = say
        Self.on = self
        _ = Self.ears
    }

    /// Whoever listens does it once and for good, however many times the window is made: a word that is heard twice gives up the step that it has just begun.
    private static let ears: Void = {
        for step in steps {
            CFNotificationCenterAddObserver(
                CFNotificationCenterGetDarwinNotifyCenter(), nil, heardOutside, "oath.do.\(step)" as CFString, nil, .deliverImmediately)
        }
    }()

    fileprivate static func heard(_ word: String) {
        on?.begin(String(word.dropFirst("oath.do.".count)))
    }

    /// One step at a time: who asks for another has given up the one of before.
    private func begin(_ next: String) {
        if !step.isEmpty { note("NOT REACHED, \(step) | \(missing)") }
        work?.cancel()
        number += 1
        step = next
        missing = "the page has not answered"
        asking = .distantPast
        shaped = nil
        refusal = ""
        work = Task { [weak self, number] in
            guard let self else { return }
            await self.follow(next, number)
        }
    }

    private func follow(_ step: String, _ number: Int) async {
        let start = Date()
        var said = start
        while number == self.number {
            let answer: [String]
            if let way = Self.turns[step] { answer = turn(way) } else { answer = await ask(step, number) }
            guard number == self.number else { return }
            if answer[0].hasPrefix("done") {
                if page.isEmpty || step == "back" || step == "pause" || step == "fallen" {
                    page = String(answer[0].dropFirst(5))
                    stopped = 0
                }
                for line in answer.dropFirst() { note(line) }
                self.step = ""
                tell("done.\(step)")
                return
            }
            missing = answer.dropFirst().joined(separator: ", ")
            if Date().timeIntervalSince(said) > 20 {
                said = Date()
                log("\(Int(said.timeIntervalSince(start))) s, not yet \(step): \(missing)")
            }
            try? await Task.sleep(nanoseconds: 400_000_000)
        }
    }

    /// A word for the test, said again every second until it asks for something else: while it opens the app or turns the phone it is busy for seconds, and what it missed it would wait for in vain.
    func tell(_ word: String) {
        let now = number
        Task { [weak self] in
            while let self, self.number == now {
                self.say(word)
                try? await Task.sleep(nanoseconds: 1_000_000_000)
            }
        }
    }

    /// Asked again now and then: a phone that is busy with something else may let it fall. The page is not told anything, and if it was keeping still it still does.
    private func turn(_ way: UIInterfaceOrientationMask) -> [String] {
        guard let view = web?.superview, let scene = view.window?.windowScene else { return ["wait", "there is no window"] }
        let size = view.bounds.size
        if (size.width > size.height) == (way != .portrait) {
            let since = shaped ?? Date()
            shaped = since
            return Date().timeIntervalSince(since) > 2 ? ["done"] : ["wait", "the window has turned, and has to stay so"]
        }
        shaped = nil
        if Date().timeIntervalSince(asking) > 15 {
            asking = Date()
            scene.requestGeometryUpdate(UIWindowScene.GeometryPreferences.iOS(interfaceOrientations: way)) { @Sendable [weak self] error in
                let why = error.localizedDescription
                Task { @MainActor [weak self] in self?.refusal = ", \(why)" }
            }
        }
        return ["wait", "the window is \(Int(size.width)) × \(Int(size.height))\(refusal)"]
    }

    /// One question to the page, with the phone as it is now. The first line is «done» or «wait», the others say what there is to say.
    private func ask(_ step: String, _ number: Int) async -> [String] {
        guard let web, let view = web.superview else { return ["wait", "there is no page"] }
        let edges = view.safeAreaInsets, size = view.bounds.size
        let phone: [String: Any] = [
            "n": number, "page": page, "stopped": stopped, "w": Double(size.width), "h": Double(size.height),
            "edges": [Double(edges.top), Double(edges.right), Double(edges.bottom), Double(edges.left)],
        ]
        return await withCheckedContinuation { go in
            web.callAsyncJavaScript(
                "return window.__oathPlay ? window.__oathPlay(step, phone) : ''", arguments: ["step": step, "phone": phone], in: nil, in: .page
            ) { answer in
                var said = "wait\nthe page does not answer"
                switch answer {
                case .success(let text): if let text = text as? String, !text.isEmpty { said = text }
                case .failure(let error): said = "wait\n\(error.localizedDescription)"
                }
                go.resume(returning: said.components(separatedBy: "\n"))
            }
        }
    }

    /// «what | how much»: a line of the table of the run.
    private func note(_ line: String) {
        log(line)
        guard let paper = Self.paper else { return }
        let ink = Data((line + "\n").utf8)
        if let pen = FileHandle(forWritingAtPath: paper) {
            _ = try? pen.seekToEnd()
            try? pen.write(contentsOf: ink)
            try? pen.close()
        } else {
            try? ink.write(to: URL(fileURLWithPath: paper))
        }
    }

    private func log(_ line: String) {
        Logger(subsystem: "oath", category: "play").notice("\(line, privacy: .public)")
    }

    /// What the page needs in order to answer, put in place before anything of the game. It changes nothing of it: it looks, and it touches what a finger would touch.
    static let script: String = {
        guard asked else { return "" }
        return #"""

        // Each test finds a phone on which nothing has fallen yet. For a photograph, and before it is closed, the page keeps still because it was asked to: for the game (web/src/falls.js) that is somebody who has thrown away a picture that stood still, and after two of them the next one would be the least there is.
        // Once each time that the app is opened: a page that has started again by itself has to remember why.
        try { if (!sessionStorage.oathOpened) { sessionStorage.oathOpened = 1; localStorage.removeItem('ultimo-gong-falls'); indexedDB.deleteDatabase('ultimo-gong-falls'); } } catch { /* nothing is kept there */ }
        window.__oathPlay = (() => {
          const G = () => window.gong, draw = window.requestAnimationFrame.bind(window), id = Math.random().toString(36).slice(2), one = (q, e = document) => e.querySelector(q);
          const size = ([w, h]) => `${Math.round(w)} × ${Math.round(h)}`, tenth = (v) => Math.round(v * 10) / 10, near = (a, b) => Math.abs(a[0] - b[0]) < 1.5 && Math.abs(a[1] - b[1]) < 1.5, like = (a, b) => Math.abs(a / b - 1) < 0.02;
          let stage = null, n = 0, last = null, ring = null, touches = 0, kept = null, S = { n: -1 }; // the pictures drawn, the last of them, the fight that was begun, what was believed when the page began to keep still, the step that is going on

          // ---- what the page believes of the glass
          const facts = (aspect) => { const s = G().stage, q = s.canvas.getBoundingClientRect(); return { win: [innerWidth, innerHeight], box: [q.width, q.height], scene: [s.w, s.h], dots: [s.canvas.width, s.canvas.height], aspect }; };
          const told = (f) => `window ${size(f.win)}, canvas ${size(f.box)}, scene ${size(f.scene)}, camera ${f.aspect.toFixed(3)}`;
          /** What does not agree with the glass of now, as the phone itself measures it. Nothing: the picture is right. */
          const wrong = (f, w, h) => [[near(f.win, [w, h]), `the window is ${size(f.win)}`], [near(f.box, [w, h]), `the canvas is ${size(f.box)}`], [near(f.scene, [w, h]), `the scene is made for ${size(f.scene)}`],
            [like(f.dots[0] / f.dots[1], w / h), `its points are ${size(f.dots)}`], [like(f.aspect, w / h), `the camera sees ${f.aspect.toFixed(3)} and not ${(w / h).toFixed(3)}`]].filter(([ok]) => !ok).map(([, says]) => says).join(', ');
          /** Every picture is counted, with what was believed when it was drawn. */
          const watch = () => {
            const s = G().stage; if (s === stage) return; stage = s; const was = s.render;
            s.render = function (scene, camera, t) {
              const out = was.call(this, scene, camera, t); if (this.lost) return out;
              const m = camera.matrixWorld.elements, eye = [m[12], m[13], m[14]], f = facts(camera.aspect), pace = last ? Math.hypot(...eye.map((v, i) => v - last.eye[i])) / Math.max(0.01, t - last.t) : 9;
              n++; last = Object.assign(f, { eye, t, pace, lit: this.fx.fade }); (kept || S).drawn?.push(f); return out;
            };
          };

          // ---- pages
          const here = () => (G().mode === 'menu' && G().ui.root.firstElementChild?.dataset.page) || '';
          const at = () => ({ home: 'main page', career: 'Carriera', shop: 'Negozio' })[here()] || (G().bout ? 'fight' : G().mode);
          /** Something is still coming in or going out. What turns for ever does not count, nor what takes too long to be the change of a page. */
          const moving = () => performance.now() - (S.came ??= performance.now()) < 10000 && document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime < 5000);
          /** As long as the game is not there: what its first card says, and for how long the page has been at it. */
          const card = () => { const t = one('#bootline')?.textContent; return `${t ? `«${t}», ` : ''}${Math.round(performance.now() / 1000)} s after it began`; };
          const page = (name) => {
            const p = here(); if (p !== name) return `the page is ${p || G().mode}`; if (one('#ui > .gone')) return 'the page of before is going away'; if (one('#ui .modal')) return 'there is a sheet over it'; return moving() ? 'it is still coming in' : '';
          };
          /** From page to page, with its own buttons. */
          const walk = (to) => {
            const p = here(), b = p && p !== to && one(`[data-a="${p === 'home' ? to : 'hub'}"]`, G().ui.root), now = performance.now();
            if (b && (S.left !== p || now - S.pressed > 8000)) { S.left = p; S.pressed = now; b.click(); } return page(to);
          };
          /** A finger on the glass, from a point of it to another (0 to 1). All at once: a picture takes longer here than a touch, and at the pace of a person each swipe would be read as a thumb that rests and then walks. */
          const touch = (x, y, dx = 0, dy = 0) => {
            const el = one('#play'), q = el.getBoundingClientRect(), pointerId = 900 + (touches++ % 9), spot = (k) => ({ clientX: q.left + q.width * (x + dx * k), clientY: q.top + q.height * (y + dy * k) });
            for (const [type, k] of [['pointerdown', 0], ...(dx || dy ? [['pointermove', 0.5], ['pointermove', 1]] : []), ['pointerup', 1]]) el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId, pointerType: 'touch', isPrimary: true, button: type === 'pointermove' ? -1 : 0, ...spot(k) }));
          };
          const HANDS = [[0.72, 0.5], [0.28, 0.5], [0.75, 0.6, 0.12, -0.15], [0.3, 0.5], [0.75, 0.6, -0.12, -0.15], [0.7, 0.45]]; // away from the two buttons, low at the sides, and from the strip of the camera, above
          const clock = (m) => m.round * m.roundTime - m.time; // seconds of the fight gone by: the clock of the round runs backwards

          // ---- what lies under the phone itself
          const SIDES = ['--st', '--sr', '--sb', '--sl'], NAMES = ['above', 'at the right', 'below', 'at the left'], sides = (v) => v.map((x, i) => (x > 0 ? `${tenth(x)} ${NAMES[i]}` : '')).filter(Boolean).join(', ') || 'nothing';
          /** What is left of a rectangle when its parents have cut it. */
          const cut = (q, e) => { let [l, t, r, b] = [q.left, q.top, q.right, q.bottom]; for (; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).overflow !== 'visible') { const c = e.getBoundingClientRect(); l = Math.max(l, c.left); t = Math.max(t, c.top); r = Math.min(r, c.right); b = Math.min(b, c.bottom); } return [l, t, r, b]; };
          const shown = (e) => !e.closest('script, style, noscript, .gone, #veil.off') && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }), short = (s) => `«${s.trim().split('\n')[0].replace(/[\s|]+/g, ' ').slice(0, 24)}»`;
          /** What a button is called: its first words, without the number that some have in a corner. */
          const named = (e) => { const T = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let t = T.nextNode(); while (t && !t.data.trim()) t = T.nextNode(); return e.getAttribute('aria-label') || t?.data || e.className; };
          /** Every word that can be read, and for every button where one touches it: a place that is larger than what is drawn there, and may begin at the very edge. What is as large as the glass is touched anywhere. */
          const things = (w, h) => {
            const out = [], r = document.createRange(), T = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            for (let t = T.nextNode(); t; t = T.nextNode()) { const e = t.parentElement; if (!t.data.trim() || !shown(e)) continue; r.selectNodeContents(t); for (const q of r.getClientRects()) out.push([short(t.data), cut(q, e)]); }
            for (const e of document.querySelectorAll('button, a[href], input, [role="button"], .knob')) { const q = e.getBoundingClientRect(); if (shown(e) && q.width * q.height < w * h * 0.6) out.push([`where one touches ${short(named(e))}`, cut(q, e.parentElement)]); }
            return out;
          };
          /** Those that a piece of the phone covers, and how much of each. */
          const under = (all, zones) => { const out = new Map(); for (const [name, [l, t, r, b]] of all) for (const [L, T, R, B, where = ''] of zones) { const w = Math.min(r, R) - Math.max(l, L), h = Math.min(b, B) - Math.max(t, T); if (w > 1 && h > 1) out.set(name + where, Math.round((100 * w * h) / ((r - l) * (b - t)))); } return out; };
          const list = (m) => { const a = [...m].map(([name, much]) => `${name} (${much}% of it)`); return a.length ? (a[0][0] === '«' ? '' : 'no word, but ') + a.slice(0, 8).join(', ') + (a.length > 8 ? ` and ${a.length - 8} more` : '') : 'nothing'; }; // the words come first
          /** The island is 126 points along the short side, in the middle, and ends 51 from the edge; an older phone has a notch, wider and from the edge. Lying down it is at one end or at the other, as one turns the phone. The bar is a line 8 points from the bottom. */
          const cuts = (w, h, [t, r, b, l]) => {
            const tall = h > w, deep = Math.max(t, r, l), [half, from, to] = deep > 50 ? [63, 11, 51] : [105, 0, 33], bar = tall ? 74 : 130;
            return { island: deep < 21 ? [] : tall ? [[w / 2 - half, from, w / 2 + half, to]] : [[from, h / 2 - half, to, h / 2 + half, ' at the left'], [w - to, h / 2 - half, w - from, h / 2 + half, ' at the right']], line: b ? [[w / 2 - bar, h - 13, w / 2 + bar, h - 8]] : [], strip: b ? [[0, h - b, w, h]] : [] };
          };

          // ---- the steps: '' when it is there, else what is still missing
          const turned = (lying) => (p) => {
            S.was ??= last || facts(G().stage.aspect); if ((p.w > p.h) !== lying) { S.drawn = null; return 'the phone is still as it was'; } S.drawn ??= []; S.turned ??= performance.now();
            if (!S.drawn.length) return 'no picture since it was turned'; const why = wrong(last, p.w, p.h); if (why) { S.right = undefined; return why; }
            S.right ??= performance.now(); const first = S.drawn.findLastIndex((f) => wrong(f, p.w, p.h)) + 1; if (S.drawn.length - first < 3) return 'it is right, and has to stay so';
            S.tell = () => { const odd = new Set(S.drawn.slice(0, first).map((f) => `${size(f.scene)} seen as ${f.aspect.toFixed(3)}`)); return [`turned, now it is ${lying ? 'lying' : 'standing'}, ${at()} | before: ${told(S.was)}; after: ${told(last)}; right ${tenth((S.right - S.turned) / 1000)} s after the phone, ${first ? `with ${first} pictures of another shape first: ${[...odd].join(', ')}` : 'from the first picture'}`]; }; return '';
          };
          /** Not the page that has answered the test: it has taken its place. again: for the steps that take any page as it is. anew: for those that wait for it. */
          const other = (p) => !!p.page && p.page !== id, again = (p) => (other(p) ? ['while nobody was waiting for it | the page has started again'] : []);
          const anew = (p) => `the page has started again: ${p.stopped ? 'the phone had stopped it' : 'it has done it by itself, as when its graphics are taken away'}; the title is there ${Math.round(performance.now() / 1000)} s after`;
          const steps = {
            title: () => (!G().ready ? `the game is still being put together: ${card()}` : G().mode !== 'title' ? `the page is ${here() || G().mode}` : !one('#veil.off') || moving() ? 'the first card is still there' : ''),
            menu: () => {
              const P = G().host.privacy, no = one('.modal.prv [data-v="say:child"]'); if (G().mode === 'title' && !S.sent) { S.sent = true; G().enter(); }
              if (no) no.click(); return no || (P.asks && !P.s.age) ? 'the question about the age has still to be answered' : page('home');
            },
            career: () => walk('career'), shop: () => walk('shop'),
            fight: () => {
              const g = G(); if (!S.sent) { const why = walk('home'); if (why) return why; S.sent = true; g.fight('metronomo'); return 'they are on their way to the ring'; }
              if (g.mode === 'intro') { touch(0.5, 0.5); return 'they are being presented'; } ring = g.bout; return g.mode !== 'fight' ? `it is at ${g.mode}` : ring.match.phase === 'fight' ? '' : `the round has still to begin, it is at ${ring.match.phase}`;
            },
            punches: () => {
              const g = G(), m = g.bout?.match; if (!m) return 'there is no fight'; if (S.tell) return ''; const now = performance.now();
              if (!S.hand) { Object.assign(S, { t: now, c: clock(m), p: n, thrown: m.p.stat.thrown, landed: m.p.stat.landed }); let k = 0; S.hand = setInterval(() => { if (g.mode === 'fight' && !g.paused) touch(...HANDS[k++ % HANDS.length]); }, 250); }
              const sec = (now - S.t) / 1000, gone = clock(m) - S.c, thrown = m.p.stat.thrown - S.thrown, landed = m.p.stat.landed - S.landed, drawn = n - S.p; if (sec < 10 || gone < 1 || thrown < 3) return `${Math.round(sec)} s, ${tenth(gone)} of the round, ${thrown} punches`;
              clearInterval(S.hand); S.tell = () => [`ten seconds of the fight | ${tenth(sec)} s, ${drawn} pictures, ${tenth(gone)} s of the round, ${thrown} punches thrown and ${landed} landed`]; return '';
            },
            // Held, see GameViewController.light: the card has done with the last picture, and for a second no other has come. And let go: it draws again. A page that gets another shape in the meantime may draw it by itself, without waiting for a beat: that is the first picture of the turn.
            still: (p) => {
              const gl = G().stage.r.getContext(), now = performance.now(); kept ??= { was: last || facts(G().stage.aspect) }; if (S.k !== n) Object.assign(S, { k: n, t: now, last: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), tell: () => again(p) });
              if (S.last && gl.clientWaitSync(S.last, gl.SYNC_FLUSH_COMMANDS_BIT, 0) === gl.TIMEOUT_EXPIRED) { S.t = now; return 'the last picture is still being drawn'; } if (now - S.t < 1000) return 'it has to stay so'; kept.drawn = []; return '';
            },
            go: () => { S.tell = () => []; return n - S.from < 2 ? 'no picture yet' : ''; },
            /** Back from another app: this page, if fifteen seconds later it is still here, or the one that has taken its place, once it is at its title. Which of the two is written. The seconds are for a page whose graphics the phone has taken away: once it said that it was there, and within three seconds it began again. */
            back: (p) => {
              const stays = Math.floor((performance.now() - S.began) / 1000), why = other(p) ? steps.title() : stays < 15 ? `has to stay: ${stays} s of 15` : ''; if (why) return `the page ${other(p) ? 'has started again' : 'is the one of before'}, and ${why}`;
              S.tell = () => [`another app in front, and back | ${other(p) ? anew(p) : 'the page is the one of before'}`]; return n - S.from < 2 ? 'no picture yet' : '';
            },
            lying: turned(true), standing: turned(false),
            edges: (p) => {
              const kept = SIDES.map((k) => parseFloat(document.documentElement.style.getPropertyValue(k)) || 0); if (kept.some((k, i) => k < p.edges[i] - 0.1)) return `the phone asks ${sides(p.edges)} and the page keeps ${sides(kept)}`;
              S.tell = () => { const all = things(p.w, p.h), z = cuts(p.w, p.h, p.edges), line = under(all, z.line), beside = new Map([...under(all, z.strip)].filter(([x]) => !line.has(x))), where = `${at()} ${p.w > p.h ? 'lying' : 'standing'}`; return [`${where}, edges | the phone asks ${sides(p.edges)}; the page keeps ${sides(kept)}`, `${where}, under the island | ${list(under(all, z.island))}`, `${where}, on the bar below | ${list(line)}; beside it: ${list(beside)}`]; }; return '';
            },
            /** Back from another app in the middle of a fight, and it is not lost: stopped on its page, for fifteen seconds too; or put aside, if the page has started again, so that whoever was playing can go on with it.
             *  While it is stopped the game draws nothing, and so it must be: what is counted here are the beats of the browser, that shows the page of the pause. */
            pause: (p) => {
              const g = G(), b = g.bout; if (other(p)) { const why = steps.title() || (g.career.s.fight ? '' : 'the fight that was going on is lost'); if (why) return `the page has started again, and ${why}`; S.tell = () => [`another app in front, and back | ${anew(p)}, and the fight that was going on has been put aside`]; return n - S.from < 2 ? 'no picture yet' : ''; }
              if (!b || b !== ring) return 'the fight of before is not there any more'; const c = clock(b.match), now = performance.now(); if (S.beats === undefined) { const mine = S, beat = () => { mine.beats++; if (mine === S) draw(beat); }; S.beats = 0; draw(beat); }
              if (!g.paused || !one('.sheet.stop [data-a="resume"]', g.ui.root)) { S.t = 0; return 'the fight has not stopped'; } if (!S.t) { S.t = now; S.c = c; S.beat = S.beats; } if (c !== S.c) { S.t = 0; return 'the clock of the round goes on'; }
              if (g.stage.lost || g.stage.r.getContext().isContextLost()) { S.t = 0; return 'the graphics have been taken away'; } const stays = Math.floor((now - S.t) / 1000); if (stays < 15) return `the fight is stopped, and has to stay so: ${stays} s of 15`; if (S.beats - S.beat < 3) return 'the fight is stopped, and its page does not move';
              S.tell = () => [`another app in front, and back | the fight is stopped on its page, ${tenth(c)} s into it, and the page is the one of before`]; return '';
            },
            /** The card that draws is taken away, as on a phone that freezes, from somebody who is fighting: «pause» leaves the fight stopped, and put aside already, and there it would prove nothing. He has had his finger on the glass for a while: in the first three seconds it would be a habit of the phone.
             *  From here on the game does everything by itself, and in a few seconds this page is not there any more: to the one that takes its place is left what it drew, and how far the fight had come. If it has gone by itself, before anybody has taken anything away, it is another story. */
            fall: (p) => {
              S.tell = () => []; const g = G(), now = performance.now(), m = g.bout?.match, gone = other(p) ? 'the page has started again' : g.stage.lost ? 'its graphics have been taken away' : ''; if (gone) return sessionStorage.oathCut ? '' : gone;
              if (!m) { const b = here() === 'home' && one('[data-a="fightBack"]', g.ui.root); if (b) b.click(); else if (g.mode === 'title' && !S.sent) { S.sent = true; g.enter(); } return 'the fight that was put aside has still to be taken up again'; }
              if (g.paused) { S.finger = undefined; one('.sheet.stop [data-a="resume"]', g.ui.root)?.click(); return 'the fight is still stopped'; } if (S.finger === undefined) { S.finger = now; S.c = clock(m); touch(0.5, 0.5); }
              if (now - S.finger < 5000) return 'somebody has just begun to touch it'; if (!(clock(m) > S.c)) return 'the fight does not go on';
              if (!S.cut) { S.cut = g.stage.r.getContext().getExtension('WEBGL_lose_context'); if (!S.cut) return 'here its graphics cannot be taken away'; sessionStorage.oathCut = JSON.stringify([g.stage.pic, clock(m)]); S.cut.loseContext(); } return 'its graphics are still there';
            },
            /** What it has done: another page has taken its place, it is at its title, it draws less than the one of before, and the fight has been put aside as it was at the last moment. */
            fallen: (p) => {
              if (!other(p)) return 'the page of before is still there'; const g = G(), [pic = -1, c = 0] = JSON.parse(sessionStorage.oathCut || '[]'), tier = (v) => (v < 0 ? 'the least' : `tier ${v}`), k = g.career?.s.fight?.pic?.m;
              const why = steps.title() || (!k ? 'the fight that was going on is lost' : clock(k) < c ? `the fight that has been put aside is an older one: ${tenth(clock(k))} s into it, and it had come to ${tenth(c)}` : !(g.stage.pic < pic) ? `it draws no less than before: ${tier(g.stage.pic)}, after ${tier(pic)}` : ''); if (why) return `the page has started again, and ${why}`;
              S.tell = () => [`its graphics taken away in the middle of a fight | ${anew(p)}, the fight has been put aside, ${tenth(clock(k))} s into it, and the picture is a lighter one: ${tier(g.stage.pic)}, after ${tier(pic)}`]; return n - S.from < 2 ? 'no picture yet' : '';
            },
            /** What the main page says of it to whoever was playing, and the three things that he can do. */
            told: () => {
              const box = one('.say.with', G().ui.root), can = ['fightBack', 'fellOk', 'fellUndo'].map((a) => box && one(`[data-a="${a}"]`, box)); if (!box) return 'the main page says nothing of it'; if (can.includes(null)) return `what he can do of it: ${can.filter(Boolean).map((b) => b.textContent.trim()).join(', ') || 'nothing'}`;
              S.tell = () => [`what the main page says of it | ${one('p', box).textContent.trim()} ${can.map((b) => `«${b.textContent.trim()}»`).join(' ')}`]; return '';
            },
            /** After a turn that did not come right: the page is told to measure the glass again, and says what it finds. */
            mend: () => { if (S.asked === undefined) { S.was = last || facts(G().stage.aspect); S.asked = n; G().resize(); } S.tell = () => [`measured again by hand, ${at()} | before: ${told(S.was)}; after: ${told(last)}`]; return n > S.asked ? '' : 'no picture since then'; },
            faults: (p) => { const f = G().faults?.last || []; S.tell = () => [`faults that the page has kept | ${f.length ? f.map((x) => `${x.what} (${x.where}, ${x.n})`).join('; ') : 'none'}`, ...again(p)]; return ''; },
            stop: () => { S.tell = () => []; return ''; },
          };

          const HALLS = { title: 'title', menu: 'main page', career: 'Carriera', shop: 'Negozio' }, QUICK = ['title', 'menu', 'career', 'shop', 'fight', 'punches'], ANY = ['faults', 'stop', 'still', 'back', 'pause', 'fall', 'fallen'], BLIND = ['mend', 'go', ...ANY]; // those that take any page as it is; those that do not look at its picture
          return (step, p) => {
            try {
              window.__oathHold?.(step === 'still'); // as long as it is asked for nothing else
              if (!G()?.stage || !G().ui) return `wait\nthe page is still being read: ${card()}`; if (!ANY.includes(step) && (other(p) || G().stage.lost)) return `wait\n${other(p) ? 'the page has started again' : 'its graphics have been taken away'}`; // it will never come: Outside.swift does not wait for the next one
              watch(); if (S.n !== p.n) { clearInterval(S.hand); S = { n: p.n, from: n, began: performance.now(), ...kept }; kept = null; }
              /** Once it is there, a picture a second is enough (GameViewController.light), and the processor is free for the test. opens: one that has taken the place of another is looked at as if it had just been opened, or it would be photographed while its lights are still down. */
              const opens = ['back', 'pause', 'fallen'].includes(step) && other(p), wait = (why, quick = opens || QUICK.includes(step)) => { window.__oathCalm = !quick; return `wait\n${why}`; }, why = steps[step](p); if (why) { S.there = undefined; return wait(why); }
              if (opens || !BLIND.includes(step)) { // seen: some pictures since it is there, the last one for the glass of now. A turn has counted its own
                S.there ??= n; const more = n - S.there; if (more < ({ edges: 1, lying: 0, standing: 0 }[step] ?? 2)) return wait(`${more} pictures since it is there`); const bad = wrong(last, p.w, p.h); if (bad) return wait(`the picture is not for this glass: ${bad}`);
                if (G().mode in { title: 1, menu: 1 } && more < 45 && (last.lit < 0.98 || last.pace > 0.4)) return wait('the camera is still on its way', true);
              }
              window.__oathCalm = true; const lines = S.tell ? S.tell() : [`${HALLS[step] || step} | there after ${tenth((performance.now() - S.began) / 1000)} s and ${n - S.from} pictures`]; return [`done ${id}`, ...lines].join('\n');
            } catch (e) { return `wait\n${e.name}: ${e.message}`; }
          };
        })();
        """#
    }()
}

/// The phone calls this on a thread of its own choice.
private func heardOutside(
    _ center: CFNotificationCenter?, _ observer: UnsafeMutableRawPointer?, _ name: CFNotificationName?, _ object: UnsafeRawPointer?, _ info: CFDictionary?
) {
    guard let name else { return }
    let word = name.rawValue as String
    Task { @MainActor in Rehearsal.heard(word) }
}

/// A drawer that is thrown away with the app.
private final class Pocket: Shelf {
    private var kept: [String: String] = [:]

    func read(_ key: String) -> String? {
        kept[key]
    }

    func write(_ key: String, _ value: String?) -> Bool {
        kept[key] = value
        return true
    }
}
#endif
