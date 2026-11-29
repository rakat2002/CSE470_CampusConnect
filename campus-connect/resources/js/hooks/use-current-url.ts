
import type { InertiaLinkProps } from '@inertiajs/react';
import { usePage } from '@inertiajs/react';
import { toUrl } from '@/lib/utils';

export type IsCurrentUrlFn = (
    urlToCheck: NonNullable<InertiaLinkProps['href']>,
    currentUrl?: string,
    startsWith?: boolean,
) => boolean;

export type IsCurrentOrParentUrlFn = (
    urlToCheck: NonNullable<InertiaLinkProps['href']>,
    currentUrl?: string,
) => boolean;

export type WhenCurrentUrlFn = <TIfTrue, TIfFalse = null>(
    urlToCheck: NonNullable<InertiaLinkProps['href']>,
    ifTrue: TIfTrue,
    ifFalse?: TIfFalse,
) => TIfTrue | TIfFalse;

export type UseCurrentUrlReturn = {
    currentUrl: string;
    isCurrentUrl: IsCurrentUrlFn;
    isCurrentOrParentUrl: IsCurrentOrParentUrlFn;
    whenCurrentUrl: WhenCurrentUrlFn;
};

const normalizePath = (path: string): string => {
    const normalized = path.replace(/\/+$/, '');
    return normalized || '/';
};

export function useCurrentUrl(): UseCurrentUrlReturn {
    const page = usePage();

    const baseUrl =
        typeof window !== 'undefined'
            ? window.location.origin
            : 'http://localhost';

    const currentUrlPath = normalizePath(
        new URL(page.url, baseUrl).pathname,
    );

    const isCurrentUrl: IsCurrentUrlFn = (
        urlToCheck,
        currentUrl,
        startsWith = false,
    ) => {
        try {
            const targetPath = normalizePath(
                new URL(toUrl(urlToCheck), baseUrl).pathname,
            );

            const urlToCompare = normalizePath(
                currentUrl ?? currentUrlPath,
            );

            if (startsWith) {
                return (
                    urlToCompare === targetPath ||
                    urlToCompare.startsWith(`${targetPath}/`)
                );
            }

            return targetPath === urlToCompare;
        } catch {
            return false;
        }
    };

    const isCurrentOrParentUrl: IsCurrentOrParentUrlFn = (
        urlToCheck,
        currentUrl,
    ) => isCurrentUrl(urlToCheck, currentUrl, true);

    const whenCurrentUrl: WhenCurrentUrlFn = (
        urlToCheck,
        ifTrue,
        ifFalse = null as never,
    ) => (isCurrentUrl(urlToCheck) ? ifTrue : ifFalse);

    return {
        currentUrl: currentUrlPath,
        isCurrentUrl,
        isCurrentOrParentUrl,
        whenCurrentUrl,
    };
}
