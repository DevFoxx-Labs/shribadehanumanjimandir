import { Calendar03Icon, Camera01Icon, Clock01Icon, File01Icon, LockPasswordIcon, Logout01Icon, Megaphone01Icon, UserAccountIcon, UserGroupIcon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/app/admin/actions";
import { Icon } from "@/components/icon";
import { AdminLoading, AdminScreen, Tile } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";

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
  const tiles = [
    s.may("shringar.publish") && <Tile key="s" href="/admin/shringar" icon={Camera01Icon} title="श्रृंगार चित्र · Shringar photo" lead="आज का श्रृंगार फ़ोटो डालें · Post today's photo" />,
    s.may("notice.publish") && <Tile key="n" href="/admin/notice" icon={Megaphone01Icon} title="सूचना · Notice" lead="सभी पेजों पर दिखने वाली सूचना · A notice on every page" />,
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
