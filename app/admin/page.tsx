import { Calendar03Icon, Camera01Icon, Clock01Icon, DeliveryTruck01Icon, File01Icon, FireIcon, Invoice01Icon, MoneyReceive01Icon, LockPasswordIcon, Logout01Icon, Megaphone01Icon, QrCode01Icon, ShoppingBag01Icon, TaskDone01Icon, UserAccountIcon, UserGroupIcon, Video01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/app/admin/actions";
import { Icon } from "@/components/icon";
import { AdminLoading, AdminScreen, Tile } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { prasadQueue } from "@/server/prasad/orders";
import { slaBreaches } from "@/server/seva/bookings";

export const metadata = { title: "डैशबोर्ड · Dashboard" };

const roleNames: Record<string, string> = {
  admin: "प्रशासक · Admin",
  content_editor: "सामग्री संपादक · Content editor",
  temple_staff: "मंदिर स्टाफ़ · Temple staff",
  seva_manager: "सेवा प्रबंधक · Seva manager",
  prasad_manager: "प्रसाद प्रबंधक · Prasad manager",
  accounts: "लेखा · Accounts",
  pujari: "पुजारी · Pujari",
};

/** The five daily tasks as big tiles (PRD ADM-11), only those this role may do. */
export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

async function Screen() {
  const s = await requireStaff();
  const seva = brand.features.sevaBooking;
  const prasad = brand.features.prasadShop;
  const pq = prasad && (s.may("prasad.orders") || s.may("prasad.pickup")) ? await prasadQueue(s.ctx.db) : null;
  const overdue = seva && s.may("booking.view") ? (await slaBreaches(s.ctx.db, new Date())).length : 0;
  const tiles = [
    seva && s.may("booking.view") && (
      <Tile key="b" href="/admin/bookings" icon={TaskDone01Icon} title="बुकिंग · Bookings" lead={overdue ? `${overdue} प्रमाण में देरी · ${overdue} proof(s) overdue` : "सूची, संपन्न, प्रमाण · Worksheet, done, proof"} alert={overdue > 0} />
    ),
    seva && s.may("booking.checkin") && <Tile key="p" href="/admin/seva/pravesh" icon={QrCode01Icon} title="काउंटर प्रवेश · Counter check-in" lead="QR या बुकिंग कोड · QR or booking code" />,
    seva && s.may("seva.manage") && <Tile key="sv" href="/admin/seva" icon={FireIcon} title="सेवाएँ · Sevas" lead="सेवा, पैकेज, दिन, नियम · Sevas, packages, days, rules" />,
    // Donations (Plan F): purposes can be prepared before the switch goes on; the ledger once it is on.
    brand.features.donations && s.may("ledger.view") && <Tile key="h" href="/admin/hisaab" icon={Invoice01Icon} title="दान लेखा · Donation accounts" lead="रसीदें, कोष, मिलान, CSV · Receipts, funds, recon, CSV" />,
    prasad && s.may("prasad.orders") && (
      <Tile key="po" href="/admin/prasad/orders" icon={DeliveryTruck01Icon} title="प्रसाद ऑर्डर · Prasad orders" lead={pq && pq.toDispatch + pq.toReady ? `${pq.toDispatch} भेजने, ${pq.toReady} तैयार करने · ${pq.toDispatch} to send, ${pq.toReady} to ready` : "पैक, भेजें, रद्द · Pack, dispatch, cancel"} alert={!!pq && pq.toDispatch + pq.toReady > 0} />
    ),
    prasad && s.may("prasad.pickup") && <Tile key="pp" href="/admin/prasad/pickup" icon={QrCode01Icon} title="प्रसाद काउंटर · Prasad counter" lead={pq?.ready ? `${pq.ready} काउंटर पर · ${pq.ready} waiting` : "QR या ऑर्डर कोड · QR or order code"} />,
    s.may("prasad.manage") && <Tile key="pr" href="/admin/prasad" icon={ShoppingBag01Icon} title="प्रसाद · Prasad" lead="प्रसाद, स्टॉक, डिलीवरी, पिनकोड · Products, stock, delivery, pincodes" />,
    s.may("daan.manage") && <Tile key="d" href="/admin/daan" icon={MoneyReceive01Icon} title="दान के उद्देश्य · Donation purposes" lead="भंडारा, गौ-सेवा… · What donors can give for" />,
    s.may("shringar.publish") && <Tile key="s" href="/admin/shringar" icon={Camera01Icon} title="श्रृंगार चित्र · Shringar photo" lead="आज का श्रृंगार फ़ोटो डालें · Post today's photo" />,
    s.may("notice.publish") && <Tile key="n" href="/admin/notice" icon={Megaphone01Icon} title="सूचना · Notice" lead="सभी पेजों पर दिखने वाली सूचना · A notice on every page" />,
    brand.features.events && s.may("events.manage") && <Tile key="ev" href="/admin/karyakram" icon={UserGroupIcon} title="पंजीकरण आयोजन · Event sign-ups" lead="भंडारा सेवक, अखंड पाठ… · Volunteers, participants" />,
    brand.features.liveDarshan && s.may("live.manage") && <Tile key="l" href="/admin/live" icon={Video01Icon} title="लाइव दर्शन · Live darshan" lead="YouTube स्ट्रीम ID · The YouTube stream ID" />,
    s.may("crowd.update") && <Tile key="c" href="/admin/crowd" icon={UserGroupIcon} title="भीड़ · Crowd" lead="अभी भीड़ कितनी है · How busy it is now" />,
    s.may("timings.override") && <Tile key="t" href="/admin/timings" icon={Clock01Icon} title="समय परिवर्तन · Timing change" lead="बंद, बदला समय, पर्व · Closures and changed hours" />,
    s.may("utsav.dates") && <Tile key="u" href="/admin/utsav" icon={Calendar03Icon} title="उत्सव तिथियाँ · Festival dates" lead="इस वर्ष की तिथियाँ · This year's dates" />,
    s.may("staff.manage") && <Tile key="st" href="/admin/staff" icon={UserAccountIcon} title="स्टाफ़ खाते · Staff accounts" lead="खाते बनाएँ या बंद करें · Create or disable" />,
    s.may("audit.view") && <Tile key="a" href="/admin/audit" icon={File01Icon} title="ऑडिट लॉग · Audit log" lead="किसने क्या बदला · Who changed what" />,
  ].filter(Boolean);
  return (
    <AdminScreen title={`नमस्ते, ${s.session.user.name}`} back={false}>
      <p className="-mt-3 text-[14.5px] text-rd-muted">{roleNames[s.session.user.role] ?? s.session.user.role}</p>
      {tiles.length ? <div className="grid gap-3 sm:grid-cols-2">{tiles}</div> : <p className="text-rd-ink-2">आपकी भूमिका के लिए अभी कोई काम नहीं · No tasks for your role yet.</p>}
      <div className="flex flex-wrap gap-3">
        <Link href="/admin/account" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-rd-line bg-white px-5 font-semibold text-sindoor-dark">
          <Icon icon={LockPasswordIcon} size={18} />
          पासवर्ड · Password
        </Link>
        <form action={signOutAction}>
          <button type="submit" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-rd-line bg-white px-5 font-semibold text-sindoor-dark">
            <Icon icon={Logout01Icon} size={18} />
            साइन आउट · Sign out
          </button>
        </form>
      </div>
    </AdminScreen>
  );
}
