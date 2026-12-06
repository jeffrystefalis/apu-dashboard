"""Regenerates APU_University_Synthetic_Data.xlsx and data.js (all tabs reconcile). Run: python scripts/generate_data.py"""
import random, math, json, datetime as dt
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
random.seed(2026)
ROOT = Path(__file__).resolve().parent.parent
MON = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
PROGS = [  # name, level, faculty, base/intake, local share, local fee (MYR, yr-1), online share
 ("Cambridge A-Level","Pre-U","Pre-University",90,.85,28000,0),("Foundation in Business","Foundation","Business",70,.7,22000,0),
 ("Foundation in IT","Foundation","Computing",60,.7,23000,0),("Certificate in Business Admin","Certificate","Business",35,.9,9000,.35),
 ("Diploma in Accounting","Diploma","Business",80,.8,26000,.1),("Diploma in IT","Diploma","Computing",75,.8,27000,.15),
 ("BSc Computer Science","Degree","Computing",150,.72,42000,.1),("BBA Business Administration","Degree","Business",160,.7,40000,.12),
 ("BA Psychology","Degree","Social Sciences",90,.75,38000,.08),("BEng Engineering","Degree","Engineering",70,.65,45000,0),
 ("MBA","Master's","Business",55,.55,52000,.45),("MSc Data Science","Master's","Computing",45,.45,48000,.5),
 ("PhD Business","Doctorate","Business",9,.4,36000,.2),("DBA","Doctorate","Business",12,.7,60000,.4),
 ("ACCA Professional","Professional","Business",60,.85,15000,.5),("Professional Cert in Digital Marketing","Professional","Business",40,.9,8000,.6)]
INTAKES = [(y, m) for y in (2024, 2025, 2026) for m in (1, 5, 9)]
SEAS = {1: .85, 5: .8, 9: 1.35}
def alloc(t, w):
    s = sum(w); raw = [t*x/s for x in w]; a = [int(r) for r in raw]
    for j in sorted(range(len(w)), key=lambda j: raw[j]-a[j], reverse=True)[:t-sum(a)]: a[j] += 1
    return a
# ---------- Enrolment ----------
enrol = []
for i, (y, m) in enumerate(INTAKES):
    for name, lvl, fac, base, ls, fee, on in PROGS:
        tot = base*SEAS[m]*(1+.035*i)*random.uniform(.9, 1.1)
        for mode, share in (("On-Campus", 1-on), ("Online", on)):
            n = round(tot*share)
            if share == 0 or n < 1: continue
            offers = math.ceil(n/random.uniform(.64, .8)); apps = math.ceil(offers/random.uniform(.5, .66))
            tgt = round(n/random.uniform(.86, 1.12)); loc = min(n, round(n*ls*random.uniform(.93, 1.07)))
            f = round(fee*(.8 if mode == "Online" else 1)*(1+.03*(y-2024)), -2)
            enrol.append({"Month": f"{y}-{m:02d}-01", "Intake": f"{MON[m]} {y}", "Faculty": fac, "Program": name, "Level": lvl,
              "Delivery": mode, "Applications": apps, "Offers": offers, "Enrolled": n, "Target": tgt, "Local": loc,
              "International": n-loc, "Local Fee": f, "Intl Fee": round(f*1.6, -2)})
for r in enrol: r["Revenue"] = r["Local"]*r["Local Fee"]+r["International"]*r["Intl Fee"]
# ---------- Sales ----------
MONTHS = [f"{y}-{m:02d}-01" for y in (2025, 2026) for m in range(1, 13) if not (y == 2026 and m > 10)]
TEAMS = ["Team Orion", "Team Atlas", "Team Nova", "Team Vega"]
NAMES = ["Aisha Rahman","Wei Jie Tan","Priya Nair","Daniel Lim","Siti Nurhaliza","Kevin Wong","Farah Aziz","Jason Lee","Mei Ling Chong",
 "Arjun Menon","Nur Aina","Ryan Teo","Hui Min Ong","Hafiz Ismail","Sarah Koh","Vikram Singh"]
REPS = [(n, TEAMS[i//4], random.uniform(.7, 1.3)) for i, n in enumerate(NAMES)]
cyc = lambda k: f"{k[:4]}-{1 if int(k[5:7]) < 5 else 5 if int(k[5:7]) < 9 else 9:02d}-01"
tot = {}
for r in enrol:
    t = tot.setdefault(r["Month"], dict(N=0, A=0, T=0, R=0))
    t["N"] += r["Enrolled"]; t["A"] += r["Applications"]; t["T"] += r["Target"]; t["R"] += r["Revenue"]
S = {(m, n): dict(Month=m, Rep=n, Team=t, Leads=0, Applications=0, Enrolments=0, Target=0, **{"Avg Revenue": 0}) for m in MONTHS for n, t, _ in REPS}
for im, t in tot.items():
    if im < "2025": continue
    y, m = int(im[:4]), int(im[5:7]); w = [r[2]*random.uniform(.85, 1.15) for r in REPS]
    en, ap, tg = alloc(t["N"], w), alloc(t["A"], w), alloc(t["T"], [1]*16)
    for j, (n, _, _) in enumerate(REPS):
        for k, (mm, share) in enumerate(((m, .6), (m+1, .4))):
            row = S[(f"{y}-{mm:02d}-01", n)]; last = k == 1
            for fld, v, sp in (("Enrolments", en[j], .6), ("Applications", ap[j], .6), ("Target", tg[j], .5)):
                a = round(v*sp); row[fld] = v-a if last else a
for mo in MONTHS:
    idx = MONTHS.index(mo); mm = int(mo[5:7]); lw = {12: 1.2, 4: 1.15, 1: 1.1, 5: 1.1, 8: 1.2, 6: .8, 7: .9, 3: .8, 2: .9, 9: 1.0, 10: .9, 11: .8}[mm]
    L = round(5200*lw*(1+.012*idx)*random.uniform(.95, 1.05))
    al = alloc(L, [r[2]*random.uniform(.85, 1.15) for r in REPS])
    for j, (n, _, _) in enumerate(REPS):
        S[(mo, n)]["Leads"] = al[j]; t = tot[cyc(mo)]; S[(mo, n)]["Avg Revenue"] = t["R"]/t["N"]
sales = list(S.values())
for r in sales: r["Revenue"] = r["Enrolments"]*r["Avg Revenue"]
# ---------- Marketing ----------
CH = [("Google Ads","Digital",.22,1.0,55),("Organic Search (Non-Google)","Digital",.14,1.0,8),("AI Search","Digital",.05,1.1,25),
 ("RedNote (Xiaohongshu)","Digital",.06,.8,30),("Meta Ads","Digital",.13,.8,40),("LinkedIn Ads","Digital",.05,1.2,95),
 ("Education Fairs","Offline",.08,1.1,70),("Agent Network","Offline",.10,1.7,45),("Referrals & Alumni","Offline",.07,2.2,12),
 ("Walk-ins & Direct","Offline",.08,1.6,5)]
mkt = []
for idx, mo in enumerate(MONTHS):
    rows = [r for r in sales if r["Month"] == mo]
    L, A, E, R = (sum(r[k] for r in rows) for k in ("Leads", "Applications", "Enrolments", "Revenue"))
    ramp = idx/(len(MONTHS)-1)
    lw = [c[2]*(1+4*ramp if c[0] == "AI Search" else 1+2*ramp if c[0].startswith("RedNote") else 1)*random.uniform(.92, 1.08) for c in CH]
    ew = [l*c[3] for l, c in zip(lw, CH)]
    la, aa, ea = alloc(L, lw), alloc(A, ew), alloc(E, ew)
    for j, c in enumerate(CH):
        mkt.append({"Month": mo, "Channel": c[0], "Type": c[1], "Spend": round(la[j]*c[4]*random.uniform(.9, 1.1)*(1+.01*idx)),
          "Leads": la[j], "Applications": aa[j], "Enrolments": ea[j], "Revenue": ea[j]*(R/E) if E else 0})
# ---------- data.js ----------
(ROOT/"data.js").write_text("window.DEMO_DATA = " + json.dumps({"enrolment": enrol, "sales": sales, "marketing": mkt}, separators=(",", ":")) + ";\n")
# ---------- Excel ----------
wb = Workbook(); F = "Arial"
HF = Font(name=F, bold=True, color="FFFFFF"); HP = PatternFill("solid", fgColor="1F3A5F"); BLUE = Font(name=F, color="0000FF"); BLK = Font(name=F)
def sheet(title, cols, rows, formulas, fmts):
    ws = wb.create_sheet(title); ws.append(cols)
    for c in ws[1]: c.font, c.fill, c.alignment = HF, HP, Alignment(horizontal="center", wrap_text=True)
    for r, row in enumerate(rows, 2):
        for ci, col in enumerate(cols, 1):
            if col in formulas: v = formulas[col].replace("{r}", str(r)); font = BLK
            else:
                v = row[col]; font = BLUE
                if col == "Month": v = dt.date.fromisoformat(v)
            c = ws.cell(r, ci, v); c.font = font
            if col in fmts: c.number_format = fmts[col]
    for i, col in enumerate(cols, 1): ws.column_dimensions[ws.cell(1, i).column_letter].width = max(13, len(col)+3)
    ws.freeze_panes = "A2"; ws.auto_filter.ref = ws.dimensions; return ws
MF = "mmm-yyyy"; N0 = "#,##0"; P1 = "0.0%"; RM = '"RM "#,##0'
ec = ["Month","Intake","Faculty","Program","Level","Delivery","Applications","Offers","Enrolled","Target","Local","International","Local Fee","Intl Fee","Revenue","Achievement %","Check"]
sheet("Enrolment", ec, enrol, {"Revenue": "=K{r}*M{r}+L{r}*N{r}", "Achievement %": "=IFERROR(I{r}/J{r},0)", "Check": '=IF(K{r}+L{r}=I{r},"OK","CHECK")'},
      {"Month": MF, "Revenue": RM, "Local Fee": RM, "Intl Fee": RM, "Achievement %": P1, **{k: N0 for k in ("Applications","Offers","Enrolled","Target","Local","International")}})
sc = ["Month","Rep","Team","Leads","Applications","Enrolments","Target","Avg Revenue","Revenue","Conversion %","Achievement %"]
sheet("Sales", sc, sales, {"Revenue": "=F{r}*H{r}", "Conversion %": "=IFERROR(F{r}/D{r},0)", "Achievement %": "=IFERROR(F{r}/G{r},0)"},
      {"Month": MF, "Avg Revenue": RM, "Revenue": RM, "Conversion %": P1, "Achievement %": P1, **{k: N0 for k in ("Leads","Applications","Enrolments","Target")}})
mc = ["Month","Channel","Type","Spend","Leads","Applications","Enrolments","Revenue","CPL","CAC","ROAS","Lead→Enrol %"]
sheet("Marketing", mc, mkt, {"CPL": "=IFERROR(D{r}/E{r},0)", "CAC": '=IFERROR(D{r}/G{r},0)', "ROAS": "=IFERROR(H{r}/D{r},0)", "Lead→Enrol %": "=IFERROR(G{r}/E{r},0)"},
      {"Month": MF, "Spend": RM, "Revenue": RM, "CPL": '"RM "#,##0.00', "CAC": RM, "ROAS": '0.0"x"', "Lead→Enrol %": "0.00%", **{k: N0 for k in ("Leads","Applications","Enrolments")}})
ne, ns, nm = len(enrol)+1, len(sales)+1, len(mkt)+1
rc = wb.create_sheet("Reconciliation")
rc.append(["Metric (Jan 2025 – Oct 2026)", "Enrolment tab", "Sales tab", "Marketing tab", "Max difference", "Status"])
E = lambda col: f'=SUMIFS(Enrolment!{col}2:{col}{ne},Enrolment!A2:A{ne},">="&DATE(2025,1,1))'
rc.append(["Enrolled students", E("I"), f"=SUM(Sales!F2:F{ns})", f"=SUM(Marketing!G2:G{nm})"])
rc.append(["Applications", E("G"), f"=SUM(Sales!E2:E{ns})", f"=SUM(Marketing!F2:F{nm})"])
rc.append(["Enrolment target", E("J"), f"=SUM(Sales!G2:G{ns})", "n/a"])
rc.append(["Revenue (RM)", E("O"), f"=SUM(Sales!I2:I{ns})", f"=SUM(Marketing!H2:H{nm})"])
rc.append(["Leads", "n/a", f"=SUM(Sales!D2:D{ns})", f"=SUM(Marketing!E2:E{nm})"])
for r in range(2, 7):
    rc[f"E{r}"] = f"=MAX(B{r}:D{r})-MIN(B{r}:D{r})" if r not in (3, 4, 5, 6) else f"=MAX(B{r}:D{r})-MIN(B{r}:D{r})"
    rc[f"F{r}"] = f'=IF(ROUND(E{r},0)<=1,"RECONCILED","CHECK")'
for row in rc.iter_rows(min_row=1):
    for c in row:
        c.font = HF if c.row == 1 else BLK
        if c.row == 1: c.fill = HP
        elif c.column in (2, 3, 4, 5): c.number_format = N0
rc.column_dimensions["A"].width = 34
for col in "BCDEF": rc.column_dimensions[col].width = 18
rd = wb["Sheet"]; rd.title = "README"
for line in ["APU University – Synthetic Data (illustrative, not real). Currency: MYR.",
 "Legend: blue text = input values you can overwrite; black text = live formulas (revenue, conversion, achievement, CPL, CAC, ROAS, checks).",
 "To use your own data: replace rows in Enrolment / Sales / Marketing keeping the headers, then drop the file onto the dashboard (processed in-browser only).",
 "Month columns must be real dates (first of month) or text like 2025-03 / Mar 2025. Row 2 of each tab is a valid example row.",
 "Booking logic: each intake's enrolments/applications are booked in the intake month and the following month; leads run all year.",
 "The Reconciliation tab proves Enrolment, Sales and Marketing totals agree (Jan 2025 – Oct 2026)."]: rd.append([line])
rd.column_dimensions["A"].width = 140
for r in rd.iter_rows():
    for c in r: c.font = Font(name=F, bold=(c.row == 1))
wb.save(ROOT/"APU_University_Synthetic_Data.xlsx"); print("OK", len(enrol), len(sales), len(mkt))
