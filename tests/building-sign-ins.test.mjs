// 🏢 DailyWizard's building sign-ins (user request 2026-12-17): a badge scanned on the list signs a person in to the
// building, their name and time in show at the top of the list until they sign out; ＋ Start task signs them in too, and
// signing out of the building signs them out of their task. Still in at midnight → signed out at midnight, flagged for a
// floor manager to check. The Labour & Cost Wizard counts the time in the building not logged on any task as shared labour
// (like a whole-building chore), and lists the stays in the 📜 Labour Log.
import { splitFiles, openSplit, saveSplit, today, fixtureDb, withFloorManager, withBadge, withCrew, badgeOf, scanBadge, answerPin, makeChecker, fresh, openSitka, loadSingle,
    openTool, dwBuilding, dwDate } from './lib/helpers.mjs';

export const title = 'DailyWizard building sign-ins (🏢 time in the building)';

export async function run(b, BASE) {
    const { results, check } = makeChecker();
    const T = today(), Y = today(-1), Y2 = today(-2);
    const db = withCrew(withBadge(withBadge(withBadge(withBadge(withFloorManager(fixtureDb()), 'Alex'), 'Blair'), 'Casey'), 'Drew'));
    // Yesterday: Blair in 8:00 → 4:30 (8.5 h); Drew in at 7:00 and never signed out. Two days ago: Alex in 9:00 → 11:00.
    const iso = (day, hm) => new Date(`${day}T${hm}:00`).toISOString();
    db._DailyWizard.buildings.B1.attendance = {
        [Y]: { at_blairyyyyy: { employee: 'Blair', in: iso(Y, '08:00'), out: iso(Y, '16:30'), badge: '1002', by: 'B1' },
               at_drewyyyyyy: { employee: 'Drew', in: iso(Y, '07:00'), badge: '1004', by: 'B1' } },
        [Y2]: { at_alexy2y2y2: { employee: 'Alex', in: iso(Y2, '09:00'), out: iso(Y2, '11:00'), badge: '1001', by: 'B1' } }
    };
    // What Blair logged yesterday, on anything (for the shared share worked by hand below)
    const loggedY = who => {
        let h = 0;
        for (const ev of db.calendarEvents) for (const e of ev.labour_map?.[Y] || []) if (e.employee === who) h += e.hours;
        for (const bd of Object.values(db._DailyWizard.buildings)) for (const list of Object.values(bd.labour?.[Y] || {})) for (const e of list) if (e.employee === who && !e.removedAt) h += e.hours;
        return h;
    };
    const blairLoggedY = loggedY('Blair'), drewLoggedY = loggedY('Drew');

    const main = await fresh(b);
    await openSitka(b, main, BASE);
    await loadSingle(b, main, db);
    const dw = await openTool(b, main, 'DailyWizard');
    await dwBuilding(b, dw, 'B1');

    const att = () => b.run(dw, `return JSON.parse(JSON.stringify(DB.data._DailyWizard.buildings.B1.attendance || {}));`);
    const bar = () => b.run(dw, `const el = document.querySelector('#listContainer .onsite-bar'); return el ? { text: el.innerText,
        chips: [...el.querySelectorAll('.onsite-chip')].map(c => ({ who: c.querySelector('.sc-who').textContent, time: c.querySelector('.sc-time').textContent })), checks: el.querySelectorAll('.onsite-check-btn').length } : null;`);
    const dlg = () => b.run(dw, `const d = document.getElementById('scanDialog'); return { open: !d.hidden, title: document.getElementById('scanTitle').textContent, msg: document.getElementById('scanMsg').textContent,
        sub: document.getElementById('scanSub').textContent, err: document.getElementById('scanErr').textContent, leave: !document.getElementById('scanLeave').hidden };`);
    const toast = () => b.run(dw, `return document.getElementById('toast').textContent;`);
    const backdateIn = (name, min) => b.run(dw, `for (const a of Object.values(DB.data._DailyWizard.buildings.B1.attendance[${JSON.stringify(T)}] || {})) if (a.employee === ${JSON.stringify(name)} && !a.out) a.in = new Date(Date.now() - ${min} * 60000 - 5000).toISOString();
        for (const s of Object.values(DB.data._DailyWizard.buildings.B1.signIns || {})) if (s.employee === ${JSON.stringify(name)}) s.since = new Date(Date.now() - ${min} * 60000 - 5000).toISOString(); renderAll();`);
    const today_ = async () => Object.values((await att())[T] || {});

    // ---- 🌙 Drew never signed out yesterday: signed out at midnight as DailyWizard opened, flagged ----
    let a = await att();
    const drew = a[Y].at_drewyyyyyy;
    const midnight = new Date(`${T}T00:00:00`).toISOString();
    check('a stay left open yesterday is signed out at midnight, flagged auto', drew.out === midnight && drew.auto === 'midnight' && !drew.checked, JSON.stringify(drew));
    check('…which counts as a change to save', await b.run(main, `return hasUnsavedChanges;`));
    let bar0 = await bar();
    check('the 🏢 bar is at the top of the list, above 🧰 Misc and the chores', bar0 && await b.run(dw, `const kids = [...document.querySelector('#listContainer').children]; const i = kids.findIndex(c => c.classList.contains('onsite-bar')); const misc = kids.findIndex(c => c.textContent.includes('Miscellaneous labour')); return i >= 0 && i < misc;`), JSON.stringify(bar0));
    check('…saying nobody is in yet, with ＋ Sign in to the building', /In Building 1 now · 0/.test(bar0.text) && /Nobody is signed in/.test(bar0.text) && /Sign in to the building/.test(bar0.text), bar0.text);
    check('…and Drew\'s midnight sign-out waiting for a floor manager to check', bar0.checks === 1 && /Signed out at midnight/.test(bar0.text) && /Drew/.test(bar0.text), bar0.text);

    // ---- A scan on the list signs Alex in to the building ----
    await scanBadge(b, dw, badgeOf('Alex'));
    let t = await today_();
    check('Alex\'s badge scanned on the list signs him in to Building 1', t.length === 1 && t[0].employee === 'Alex' && !t[0].out && t[0].badge === '1001' && Date.now() - Date.parse(t[0].in) < 20000, JSON.stringify(t));
    check('…the toast says so', /Alex signed in to Building 1/.test(await toast()), await toast());
    let bb = await bar();
    check('…and his name and running time show at the top', bb.chips.length === 1 && bb.chips[0].who === 'Alex' && /^\d\d:\d\d$/.test(bb.chips[0].time) && /now · 1/.test(bb.text), JSON.stringify(bb));

    // ---- ＋ Sign in to the building with a crew badge asks how many ----
    await b.run(dw, `document.querySelector('.onsite-start').click();`, { user: true });
    let d = await dlg();
    check('＋ Sign in to the building asks for a badge, titled with the building', d.open && /sign in to Building 1/.test(d.msg) && /Building 1/.test(d.title), JSON.stringify(d));
    await scanBadge(b, dw, badgeOf('Crew A'));
    check('…a crew badge asks how many', /How many on Crew A/.test((await dlg()).msg));
    await b.run(dw, `document.getElementById('scanCrewSize').value = '3'; document.getElementById('scanOk').click();`, { user: true });
    t = await today_();
    check('…3 of the crew are in', t.some(x => x.employee === 'Crew A' && x.crewSize === 3) && (await bar()).chips.some(c => c.who === '👥 Crew A × 3'), JSON.stringify(t));

    // ---- ＋ Start task: Blair isn't in yet, so he's signed in to the building too ----
    const row = match => `[...document.querySelectorAll('#listContainer .task-row')].find(r => r.querySelector('.task-name')?.textContent.includes(${JSON.stringify(match)}))`;
    await b.run(dw, `${row('Water plants')}.querySelector('.signin-start').click();`, { user: true });
    await scanBadge(b, dw, badgeOf('Blair'));
    t = await today_();
    check('＋ Start task signs Blair in to the building too', t.some(x => x.employee === 'Blair' && !x.out) && /signed in to Building 1 too/.test(await toast()), await toast());

    // ---- A scan while on a task: ⏹ the task, or 🏢 the building (both) ----
    await backdateIn('Blair', 45);
    await scanBadge(b, dw, badgeOf('Blair'));
    d = await dlg();
    check('Blair\'s scan asks to sign him out of the task, with 🏢 Sign out of the building beside it', d.open && /out of this task/.test(d.msg) && d.leave, JSON.stringify(d));
    await b.run(dw, `document.getElementById('scanLeave').click();`, { user: true });
    t = await today_();
    const blairT = t.find(x => x.employee === 'Blair');
    const wat = await b.run(dw, `return DB.data._DailyWizard.buildings.B1.labour[${JSON.stringify(T)}]?.wat1 || [];`);
    check('🏢 Sign out of the building signs him out of both: 45m in, 45m on Water plants', blairT.out && Math.round((Date.parse(blairT.out) - Date.parse(blairT.in)) / 60000) === 45 &&
        wat.some(e => e.employee === 'Blair' && Math.abs(e.hours - 0.75) < 0.001) && !(await b.run(dw, `return Object.values(DB.data._DailyWizard.buildings.B1.signIns || {}).some(s => s.employee === 'Blair');`)), JSON.stringify({ blairT, wat }));
    bb = await bar();
    check('…he\'s off the "in now" chips, under "Signed out today" with his times', !bb.chips.some(c => c.who === 'Blair') && /Signed out today:/.test(bb.text) && /Blair .*45m/.test(bb.text), bb.text);

    // ---- A scan of someone in, on no task: sign out of the building, by itself after 5 s ----
    await backdateIn('Alex', 90);
    await scanBadge(b, dw, badgeOf('Alex'));
    d = await dlg();
    check('Alex\'s scan (on no task) asks to sign him out of Building 1, counting down', d.open && /Sign Alex out of Building 1/.test(d.msg) && /Signing out in/.test(d.sub) && !d.leave, JSON.stringify(d));
    await b.sleep(5600);
    const alexT = (await today_()).find(x => x.employee === 'Alex');
    check('…and signs him out after 5 s: in for 1h 30m', !(await dlg()).open && alexT.out && /in for 1h 30m/.test(await toast()), await toast());

    // ---- Tapping a chip waits for that person's own badge ----
    await b.run(dw, `[...document.querySelectorAll('.onsite-chip')].find(c => c.textContent.includes('Crew A')).click();`, { user: true });
    check('tapping the crew\'s chip waits for its badge', /Scan Crew A’s badge to sign out of Building 1/.test((await dlg()).msg));
    await scanBadge(b, dw, badgeOf('Drew'));
    check('…someone else\'s badge doesn\'t sign it out', /Drew’s badge/.test((await dlg()).err));
    await b.run(dw, `document.getElementById('scanCancel').click();`);

    // ---- 🌙 A floor manager checks Drew's midnight sign-out: he left at 5:15 p.m. ----
    await b.run(dw, `document.querySelector('.onsite-check-btn').click();`, { user: true });
    check('the check asks when he really left', await b.run(dw, `return !!document.getElementById('midnightDialog') && /signed out at midnight/.test(document.getElementById('midnightDialog').textContent);`));
    await b.run(dw, `document.getElementById('mdTime').value = '17:15'; document.querySelector('#midnightDialog [data-act="time"]').click();`, { user: true });
    await answerPin(b, dw);
    const drew2 = (await att())[Y].at_drewyyyyyy;
    check('…a floor manager\'s PIN saves it: out at 5:15 p.m., checked by Casey, midnight kept as was', drew2.out === iso(Y, '17:15') && drew2.checked?.name === 'Casey' && drew2.checked.was === midnight && drew2.auto === 'midnight', JSON.stringify(drew2));
    check('…and it leaves the list to check', (await bar()).checks === 0);

    // ---- Another day: who was in, read only ----
    await dwDate(b, dw, Y);
    bb = await bar();
    check('yesterday\'s list shows who was in, with no ＋ Sign in', /In Building 1 on/.test(bb.text) && /Blair/.test(bb.text) && /Drew/.test(bb.text) && !/Sign in to the building/.test(bb.text) && /checked by Casey/.test(bb.text), bb.text);
    await dwDate(b, dw, T);

    // ---- The Labour & Cost Wizard: time in the building not on a task is shared labour ----
    const ew = await openTool(b, main, 'EmployeeWizard');
    const rows = await b.run(ew, `return rptOnSiteLabour().map(r => ({ date: r.date, person: r.person, hours: r.hours, kind: r.kind, b: r.buildingId }));`);
    const blairY = rows.find(r => r.person === 'Blair' && r.date === Y);
    check('Blair\'s 8.5 h in yesterday, less what he logged that day, is shared labour in Building 1', blairY && blairY.kind === 'onsite' && blairY.b === 'B1' && Math.abs(blairY.hours - (8.5 - blairLoggedY)) < 0.01, JSON.stringify({ blairY, blairLoggedY }));
    const blairT2 = rows.find(r => r.person === 'Blair' && r.date === T);
    check('…today his 45m were all on Water plants: nothing shared', !blairT2, JSON.stringify(blairT2));
    const drewY = rows.find(r => r.person === 'Drew' && r.date === Y);
    check('Drew\'s day ends at the time the floor manager set (7:00 → 5:15 = 10h 15m, less what he logged)', drewY && Math.abs(drewY.hours - (10.25 - drewLoggedY)) < 0.01, JSON.stringify({ drewY, drewLoggedY }));
    // ---- Signed in at two buildings at once (each device saves its own file): the time counts once ----
    const two = await b.run(ew, `
        const Y = ${JSON.stringify(Y)}, b2 = DB.data._DailyWizard.buildings.B2;
        ((b2.attendance = b2.attendance || {})[Y] = b2.attendance[Y] || {}).at_blairb2b2b2 = { employee: 'Blair', in: new Date(Y + 'T12:00:00').toISOString(), out: new Date(Y + 'T18:00:00').toISOString(), badge: '1002', by: 'B2' };
        const rows = rptOnSiteLabour().filter(r => r.person === 'Blair' && r.date === Y);
        const st = onSiteStays().filter(x => x.person === 'Blair' && x.day === Y).map(x => ({ bid: x.bid, hours: x.hours, overlap: x.overlap }));
        return { total: rows.reduce((n, r) => n + r.hours, 0), b2: rows.filter(r => r.buildingId === 'B2').reduce((n, r) => n + r.hours, 0), st };`);
    check('Blair in Building 1 (8:00–4:30) and Building 2 (12:00–6:00) the same day counts 8:00–6:00 once: 10 h less what he logged', Math.abs(two.total - (10 - blairLoggedY)) < 0.01 && two.st.find(x => x.bid === 'B2')?.hours === 1.5 && two.st.find(x => x.bid === 'B2')?.overlap, JSON.stringify(two));
    // ---- A closed-out lot's task hours (gone to its archive, kept in its crop summary) still count as logged ----
    const closedLog = await b.run(ew, `
        const Y = ${JSON.stringify(Y)}, before = rptOnSiteLabour().filter(r => r.person === 'Blair' && r.date === Y).reduce((n, r) => n + r.hours, 0);
        DB.data._EmployeeWizard.crops = DB.data._EmployeeWizard.crops || {};
        DB.data._EmployeeWizard.crops.LGONE = { labour: { byBuilding: { B1: { [Y]: { people: { Blair: 2 } } } } } };
        const after = rptOnSiteLabour().filter(r => r.person === 'Blair' && r.date === Y).reduce((n, r) => n + r.hours, 0);
        delete DB.data._EmployeeWizard.crops.LGONE; delete DB.data._DailyWizard.buildings.B2.attendance;
        return { before, after };`);
    check('a closed-out lot\'s 2 h on Blair\'s day (kept with its crop summary) come off his shared building time', Math.abs(closedLog.before - closedLog.after - 2) < 0.01, JSON.stringify(closedLog));
    await b.run(ew, `for (const a of Object.values(DB.data._DailyWizard.buildings.B1.attendance[${JSON.stringify(T)}])) if (a.employee === 'Crew A') { a.in = new Date(Date.now() - 2 * 3600000).toISOString(); a.out = new Date(Date.now() - 3600000).toISOString(); }`);
    const crew = await b.run(ew, `return rptOnSiteLabour().find(r => r.person === 'Crew A' && r.date === ${JSON.stringify(T)}) || null;`);
    check('a crew counts person-hours: 3 of them in for an hour = 3 h', crew && Math.abs(crew.hours - 3) < 0.01, JSON.stringify(crew));
    check('the shared pool carries it (rptOtherLabour)', await b.run(ew, `return rptOtherLabour().some(r => r.kind === 'onsite' && r.person === 'Blair');`));

    // ---- 🔒 A frozen month: hours logged late on a day of building time aren't counted twice ----
    // Alex in Building 1 for 8 h on a day of an earlier month; the month is frozen; then 3 h on a crop task are logged for
    // that day. The frozen building share keeps its rate for the 5 h still shared, and Setup & data marks the month changed.
    const D = today(-40), DM = D.slice(0, 7);
    const fz = await b.run(ew, `
        const D = ${JSON.stringify(D)}, b1 = DB.data._DailyWizard.buildings.B1;
        (b1.attendance[D] = b1.attendance[D] || {}).at_alexfrozen = { employee: 'Alex', in: new Date(D + 'T08:00:00').toISOString(), out: new Date(D + 'T16:00:00').toISOString(), badge: '1001', by: 'B1' };
        delete (DB.data._EmployeeWizard.overheadCosts || {})[${JSON.stringify(DM)}];
        const logged = rptOtherLabour().filter(r => r.kind === 'onsite' && r.date === D && r.person === 'Alex').reduce((n, r) => n + r.hours, 0);
        const froze = rptFreezeOverhead(rptModel());
        const row = (DB.data._EmployeeWizard.overheadCosts[${JSON.stringify(DM)}]?.rows || []).find(r => r[0] === D && r[1] === 'B1' && r[3] === 'onsite');
        const before = rptOverheadBy(rptModel(), D, D).get('B1')?.cost || 0, otherBefore = rptOtherCost(rptModel(), D, D);
        const ev = DB.data.calendarEvents.find(e => e.sourceTool === 'CropLabourWizard' && e.lotId);
        ((ev.labour_map = ev.labour_map || {})[D] = ev.labour_map[D] || []).push({ id: 'le_latefrozen', employee: 'Alex', hours: 3 });
        const after = rptOverheadBy(rptModel(), D, D).get('B1')?.cost || 0, otherAfter = rptOtherCost(rptModel(), D, D);
        const cmp = rptOverheadCompare(rptModel()).find(x => x.ym === ${JSON.stringify(DM)});
        return { logged, froze, row, before, after, otherBefore, otherAfter, wage: wageOn('Alex', D), changed: !!cmp?.changed };`);
    check('a past month with building time is frozen: Alex\'s 8 h in the building, priced', fz.froze.includes(DM) && fz.row && Math.abs(fz.row[4] - 8) < 0.01 && Math.abs(fz.row[5] - 8 * fz.wage) < 0.01, JSON.stringify(fz));
    check('…3 h logged on a crop task that day afterwards take 3 h off the frozen building share (not counted twice)', Math.abs((fz.before - fz.after) - 3 * fz.wage) < 0.01 && Math.abs((fz.otherBefore.cost - fz.otherAfter.cost) - 3 * fz.wage) < 0.01, JSON.stringify(fz));
    check('…and Setup & data marks the month changed since it was frozen', fz.changed, JSON.stringify(fz));
    // 📜 Labour Log: the 🏢 card
    await b.run(ew, `document.getElementById('tabLog').click();`, { user: true });
    const log = await b.run(ew, `document.getElementById('logFrom').value = ${JSON.stringify(Y2)}; document.getElementById('logFrom').dispatchEvent(new Event('change')); return document.getElementById('logOpen').innerText;`);
    check('the 📜 Labour Log lists the stays: in → out, time in, on tasks, not on a task', /Time in the building/.test(log) && /Blair/.test(log) && /Drew/.test(log) && /Alex/.test(log) && /checked by Casey/.test(log) && /Not on a task/i.test(log), log.slice(0, 600));
    // ---- On Building 1's device the sign-ins are saved in Building-B1.json, and the office sees them ----
    await b.run(main, `Tools.close();`);
    const office = await fresh(b);
    const files = await splitFiles(b, office, BASE, withBadge(withFloorManager(fixtureDb()), 'Alex'));
    await openSplit(b, office, BASE, 'B1', files);
    const tab = await openTool(b, office, 'DailyWizard');
    await scanBadge(b, tab, badgeOf('Alex'));
    check('on Building 1\'s device a scan on the list signs Alex in', await b.run(tab, `return Object.values(DB.data._DailyWizard.buildings.B1.attendance?.[${JSON.stringify(T)}] || {}).some(a => a.employee === 'Alex' && !a.out);`));
    await b.run(office, `Tools.close();`);
    const out = await saveSplit(b, office);
    const saved = out['Building-B1.json'] && JSON.parse(out['Building-B1.json'])._DailyWizard.buildings.B1.attendance?.[T];
    check('…saved in Building-B1.json, Main.json untouched', Object.keys(out).join() === 'Building-B1.json' && Object.values(saved || {}).some(a => a.employee === 'Alex'), Object.keys(out).join());
    await openSplit(b, office, BASE, 'office', { ...files, ...out });
    const offTab = await openTool(b, office, 'DailyWizard');
    await dwBuilding(b, offTab, 'B1');
    const offBar = await b.run(offTab, `const el = document.querySelector('#listContainer .onsite-bar'); return el ? { text: el.innerText, start: !!el.querySelector('.onsite-start') } : null;`);
    check('the office sees who is in Building 1, with no ＋ Sign in (Building 1\'s list is its own)', offBar && /Alex/.test(offBar.text) && !offBar.start, JSON.stringify(offBar));
    await b.run(office, `Tools.close();`);
    return results;
}
