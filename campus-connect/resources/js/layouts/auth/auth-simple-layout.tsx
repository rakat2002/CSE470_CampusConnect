import { Link } from '@inertiajs/react';
import { GraduationCap } from 'lucide-react';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-svh items-center justify-center bg-[#f0f6fc] p-4 sm:p-6 md:p-10 dark:bg-[#0a1628]">
            <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-[#d4e3f5] bg-white shadow-xl md:grid-cols-2 dark:border-blue-900/50 dark:bg-[#102038]">
                {/* Left Side: BRAC University Blue Brand Panel */}
                <div className="flex flex-col justify-center bg-gradient-to-br from-[#003a75] via-[#0052a5] to-[#0b6bc8] p-8 text-white sm:p-10">
                    <Link
                        href={home()}
                        className="inline-flex items-center gap-3"
                    >
                        <div className="flex size-12 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/30">
                            <GraduationCap className="size-7 text-white" />
                        </div>
                        <div>
                            <p className="text-xl font-bold leading-tight">
                                CampusConnect
                            </p>
                            <p className="text-xs text-blue-100">
                                BRAC University
                            </p>
                        </div>
                    </Link>

                    <h2 className="mt-8 text-2xl font-bold leading-snug">
                        One simple portal for your campus life.
                    </h2>
                    <p className="mt-3 text-sm text-blue-100">
                        Sign in to access all CampusConnect features from one
                        central place.
                    </p>
                </div>

                {/* Right Side: Clean White Form Panel */}
                <div className="flex flex-col justify-center p-6 sm:p-10">
                    <div className="mb-6 space-y-1.5">
                        <h1 className="text-2xl font-bold text-[#0f2544] dark:text-white">
                            {title}
                        </h1>
                        <p className="text-sm text-[#4c6482] dark:text-blue-200/80">
                            {description}
                        </p>
                    </div>

                    {children}
                </div>
            </div>
        </div>
    );
}
