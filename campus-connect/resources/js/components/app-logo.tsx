import { GraduationCap } from 'lucide-react';

export default function AppLogo() {
    return (
        <>
            <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-[#0052A5] text-white shadow-sm">
                <GraduationCap className="size-5" />
            </div>
            <div className="ml-1 grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-bold text-[#003E80] dark:text-blue-200">
                    CampusConnect
                </span>
                <span className="truncate text-[10px] font-medium text-muted-foreground">
                    BRAC University
                </span>
            </div>
        </>
    );
}
