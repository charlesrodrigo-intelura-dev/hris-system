import { Metadata } from "next";
import {
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  Globe2,
  Mail,
  MapPin,
  Phone,
  type LucideIcon,
} from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/db/prisma";
import { redirect } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Profile",
};

function formatEnum(value?: string | null) {
  if (!value) return "";
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatName(
  fullName?: string | null,
  name?: string | null,
  firstName?: string | null,
  lastName?: string | null,
) {
  const fromParts = [firstName, lastName].filter(Boolean).join(" ").trim();
  return fromParts || fullName || name || "Employee";
}

function initialsFromName(name: string) {
  const [a = "", b = ""] = name.trim().split(/\s+/);
  return `${a.charAt(0)}${b.charAt(0)}`.toUpperCase() || "U";
}

function formatDate(value?: Date | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(value);
}

function formatDateTime(value?: Date | null) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

function getMonthDiff(startDate?: Date | null) {
  if (!startDate) return null;
  const start = new Date(startDate);
  const now = new Date();

  let months =
    (now.getFullYear() - start.getFullYear()) * 12 +
    (now.getMonth() - start.getMonth());

  if (now.getDate() < start.getDate()) months -= 1;
  return Math.max(0, months);
}

function formatTenureShort(startDate?: Date | null) {
  const months = getMonthDiff(startDate);
  if (months == null) return "-";
  if (months < 1) return "Less than a month";
  if (months < 12) return `${months} month${months === 1 ? "" : "s"}`;

  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  if (!remMonths) return `${years} year${years === 1 ? "" : "s"}`;
  return `${years} year${years === 1 ? "" : "s"} ${remMonths} month${remMonths === 1 ? "" : "s"}`;
}

function SidebarMetaRow({
  icon: Icon,
  value,
}: {
  icon: LucideIcon;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2 text-sm text-slate-700">
      <Icon className="h-4 w-4 text-slate-500" />
      <span>{value}</span>
    </div>
  );
}

function ProfileField({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-[0.04em] text-slate-600">
        {label}
      </p>
      <div
        className={cn(
          "flex min-h-10 items-center rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900",
          value === "-" && "text-slate-500",
          valueClassName
        )}
      >
        {value}
      </div>
    </div>
  );
}

export default async function Profile() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      fullName: true,
      firstName: true,
      lastName: true,
      email: true,
      image: true,
      isActive: true,
      role: true,
      officeLocation: true,
      country: true,
      phoneNo: true,
      dateOfBirth: true,
      gender: true,
      address: true,
      postCode: true,
      nationalId: true,
      linkedIn: true,
      workEligibility: true,
      position: true,
      updatedAt: true,
      department: {
        select: {
          departmentName: true,
        },
      },
      hireDate: true,
      employmentType: true,
      manager: {
        select: {
          name: true,
          fullName: true,
          firstName: true,
          lastName: true,
          email: true,
          image: true,
        },
      },
      directReports: {
        take: 3,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          fullName: true,
          firstName: true,
          lastName: true,
          email: true,
          image: true,
        },
      },
      _count: {
        select: {
          directReports: true,
        },
      },
    },
  });

  const displayName = formatName(
    user?.fullName,
    user?.name ?? session.user.name,
    user?.firstName,
    user?.lastName,
  );

  const reportsToLabel = user?.manager
    ? formatName(
        user.manager.fullName,
        user.manager.name,
        user.manager.firstName,
        user.manager.lastName,
      )
    : "-";

  const locationLabel =
    user?.officeLocation || formatEnum(user?.country) || "Location not set";
  const activeBadge = user?.isActive ? "Employed (Active)" : "Not active";
  const employmentLabel = formatEnum(user?.employmentType) || "-";
  const positionLabel = user?.position || formatEnum(user?.role) || "Employee";
  const birthDateLabel = formatDate(user?.dateOfBirth);
  const startDateLabel = formatDate(user?.hireDate);
  const positionDuration = formatTenureShort(user?.hireDate);
  const lastUpdated = formatDateTime(user?.updatedAt);
  const directReportsCount = user?._count.directReports ?? 0;
  const managerLabel =
    reportsToLabel === "-" ? "-" : `${reportsToLabel}${user?.manager?.email ? ` (${user.manager.email})` : ""}`;
  const nationalityLabel = formatEnum(user?.country) || "-";
  const cityLabel = user?.officeLocation || "-";
  const addressLabel = user?.address || "-";
  const postCodeLabel = user?.postCode || "-";
  const employeeNumber = user?.nationalId || "-";
  const linkedInLabel = user?.linkedIn || "-";
  const contractLabel = user?.workEligibility || employmentLabel;
  const tabs = [
    "Personal",
    "Education",
    "Job",
    "Documents",
    "Tasks",
    "Time off",
    "Time tracking",
    "Training",
    "Performance",
    "Assets",
  ];

  return (
    <section className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
      <div className="mx-auto max-w-[1500px]">
        <div className="grid gap-6 xl:grid-cols-[290px_minmax(0,1fr)]">
          <aside className="space-y-5">
            <div className="px-1 py-1">
              <div className="flex flex-col items-center text-center">
                <Avatar className="h-20 w-20 border border-[#BFDBFE]">
                  <AvatarImage src={user?.image ?? undefined} alt={displayName} />
                  <AvatarFallback className="bg-[#DBEAFE] text-[#0B1F5F]">
                    {initialsFromName(displayName)}
                  </AvatarFallback>
                </Avatar>

                <button
                  type="button"
                  className="mt-4 inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  Actions
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>

                <h1 className="mt-4 text-3xl font-semibold text-[#0F172A]">
                  {displayName}
                </h1>
                <p className="mt-1 text-sm text-slate-600">{positionLabel}</p>
              </div>
            </div>

            <div className="space-y-2 px-1">
              <SidebarMetaRow
                icon={CalendarDays}
                value={`${startDateLabel} (${positionDuration})`}
              />
              <SidebarMetaRow
                icon={BriefcaseBusiness}
                value={user?.department?.departmentName ?? "-"}
              />
              <SidebarMetaRow icon={Globe2} value={nationalityLabel} />
              <SidebarMetaRow icon={MapPin} value={locationLabel} />
            </div>

            <div className="space-y-4 px-1">
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">Manager</p>
                <div className="mt-2 flex items-center gap-2">
                  <Avatar className="h-8 w-8 border border-slate-200">
                    <AvatarImage src={user?.manager?.image ?? undefined} alt={reportsToLabel} />
                    <AvatarFallback className="bg-slate-100 text-[10px] text-slate-700">
                      {initialsFromName(reportsToLabel === "-" ? "N A" : reportsToLabel)}
                    </AvatarFallback>
                  </Avatar>
                  <p className="text-sm text-slate-700">{reportsToLabel}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-[#0F172A]">Team</p>
                <div className="mt-2 flex items-center">
                  {user?.directReports?.length ? (
                    user.directReports.map((member) => {
                      const memberName = formatName(
                        member.fullName,
                        member.name,
                        member.firstName,
                        member.lastName
                      );

                      return (
                        <Avatar
                          key={member.id}
                          className="-ml-1.5 h-8 w-8 border-2 border-white first:ml-0"
                        >
                          <AvatarImage src={member.image ?? undefined} alt={memberName} />
                          <AvatarFallback className="bg-slate-100 text-[10px] text-slate-700">
                            {initialsFromName(memberName)}
                          </AvatarFallback>
                        </Avatar>
                      );
                    })
                  ) : (
                    <p className="text-sm text-slate-500">-</p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2 px-1">
              <p className="text-sm font-semibold text-[#0F172A]">Contact details</p>
              <SidebarMetaRow icon={Phone} value={user?.phoneNo ?? "-"} />
              <SidebarMetaRow
                icon={Mail}
                value={user?.email ?? session.user.email ?? "-"}
              />
              <p className="pt-2 text-xs text-slate-500">
                Profile updated: {lastUpdated}
              </p>
            </div>
          </aside>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto border-b border-slate-200 px-4 sm:px-6">
              <nav className="flex min-w-max gap-5">
                {tabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={cn(
                      "border-b-2 py-3 text-sm font-medium transition-colors",
                      tab === "Personal"
                        ? "border-[#1D4ED8] text-[#0F172A]"
                        : "border-transparent text-slate-500 hover:text-slate-700"
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </nav>
            </div>

            <div className="space-y-8 px-4 py-5 sm:px-6">
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-[#0F172A]">
                    Basic information
                  </h2>
                  <button
                    type="button"
                    className="text-sm font-medium text-[#1D4ED8] hover:underline"
                  >
                    Customize
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <ProfileField label="Name *" value={user?.firstName || "-"} />
                  <ProfileField label="Surname *" value={user?.lastName || "-"} />
                  <ProfileField label="Birth date" value={birthDateLabel} />
                  <ProfileField label="Gender" value={formatEnum(user?.gender) || "-"} />
                  <ProfileField label="Marital status" value="-" />
                  <ProfileField label="Nationality" value={nationalityLabel} />
                  <ProfileField label="Citizenship" value={nationalityLabel} />
                  <ProfileField label="Address" value={addressLabel} />
                  <ProfileField label="City" value={cityLabel} />
                  <ProfileField label="Country" value={nationalityLabel} />
                  <ProfileField label="Postal code" value={postCodeLabel} />
                  <ProfileField label="Employee number" value={employeeNumber} />
                  <ProfileField label="Reports to" value={managerLabel} />
                  <ProfileField
                    label="Direct reports"
                    value={
                      directReportsCount > 0 ? String(directReportsCount) : "-"
                    }
                  />
                  <ProfileField label="Employment contract" value={contractLabel} />
                  <ProfileField
                    label="Time in current position"
                    value={positionDuration}
                  />
                  <ProfileField label="Start date" value={startDateLabel} />
                  <ProfileField
                    label="Access level"
                    value={formatEnum(user?.role) || "-"}
                  />
                </div>
              </section>

              <section>
                <h2 className="mb-4 text-xl font-semibold text-[#0F172A]">
                  Contact information
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <ProfileField
                    label="Email *"
                    value={user?.email ?? session.user.email ?? "-"}
                    valueClassName="text-[#C46A19]"
                  />
                  <ProfileField label="Phone" value={user?.phoneNo ?? "-"} />
                  <ProfileField label="Personal email" value="-" />
                  <ProfileField label="LinkedIn" value={linkedInLabel} />
                  <ProfileField label="Office location" value={locationLabel} />
                  <ProfileField
                    label="Status"
                    value={activeBadge}
                    valueClassName="text-emerald-700"
                  />
                </div>
              </section>

              <section>
                <h2 className="mb-4 text-xl font-semibold text-[#0F172A]">Family</h2>
                <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-sm text-slate-500">
                  No family records added yet.
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
