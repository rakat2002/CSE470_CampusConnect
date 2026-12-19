import { Head, Link, router } from '@inertiajs/react';
import { Flag } from 'lucide-react';
import { formatDate, HubError, HubHeader } from '@/components/resource-hub-ui';
import { Button } from '@/components/ui/button';

interface Report {
    id: number;
    reason: string;
    reported_by: string | null;
    created_at: string;
    type: 'resource' | 'question' | 'reply' | 'gallery_item' | 'newsletter_article' | 'food_seller' | 'food_item' | 'collaboration_post' | 'alumni_profile' | 'ride' | 'housing_post' | 'transport_route' | false;
    target_exists: boolean;
    is_own_content: boolean;
    target_hidden: boolean;
    target_text: string;
    target_link: string | null;
}

interface Props {
    reports: Report[];
}

// Reports from every feature that uses the shared report system
const typeLabel: Record<string, string> = {
    resource: 'Study resource',
    question: 'Question',
    reply: 'Reply',
    gallery_item: 'Gallery item',
    newsletter_article: 'Newsletter article',
    food_seller: 'Food seller',
    food_item: 'Food listing',
    collaboration_post: 'Collaboration post',
    alumni_profile: 'Alumni profile',
    ride: 'Carpool ride',
    housing_post: 'Housing post',
    transport_route: 'Transport route',
};

export default function Reports({ reports }: Props) {
    function hide(report: Report) {
        if (!window.confirm(`Hide "${report.target_text}"? Students will no longer see it.`)) return;

        router.patch(`/content-reports/${report.id}/hide`, {}, { preserveScroll: true });
    }

    function dismiss(id: number) {
        router.patch(`/content-reports/${id}/dismiss`, {}, { preserveScroll: true });
    }

    return (
        <>
            <Head title="Reported Content" />

            <div className="flex flex-col gap-6 p-6">
                <HubHeader active="reports" isAdmin={true} reportCount={reports.length} />
                <HubError />

                <h2 className="text-lg font-semibold">Pending reports ({reports.length})</h2>

                {reports.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">No pending reports. Everything is clear.</p>
                ) : (
                    <div className="grid gap-3">
                        {reports.map((report) => (
                            <article key={report.id} className="grid gap-2 rounded-xl border bg-card p-4 shadow-sm">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                                        {(report.type && typeLabel[report.type]) || 'Content'}
                                    </span>
                                    {report.target_hidden && <span className="inline-flex rounded-full bg-destructive px-2.5 py-0.5 text-xs font-semibold text-white">Already hidden</span>}
                                    <span className="text-xs text-muted-foreground">
                                        reported by {report.reported_by ?? 'Unknown'} · {formatDate(report.created_at)}
                                    </span>
                                </div>

                                <p className="font-medium">
                                    {report.target_link ? (
                                        <Link href={report.target_link} className="text-brand hover:underline">
                                            {report.target_text}
                                        </Link>
                                    ) : (
                                        report.target_text
                                    )}
                                </p>

                                <p className="flex items-start gap-2 rounded-md bg-muted p-2 text-sm">
                                    <Flag className="mt-0.5 size-3.5 shrink-0 text-destructive" />
                                    {report.reason}
                                </p>

                                {/* Admins are also students: reports about their own content go to another admin */}
                                {report.is_own_content ? (
                                    <p className="text-sm text-muted-foreground">This report is about your own content, so another admin must review it.</p>
                                ) : (
                                    <div className="flex flex-wrap gap-2">
                                        {report.target_exists && !report.target_hidden && (
                                            <Button size="sm" variant="destructive" onClick={() => hide(report)}>
                                                Hide content
                                            </Button>
                                        )}
                                        <Button size="sm" variant="outline" onClick={() => dismiss(report.id)}>
                                            {report.target_hidden || !report.target_exists ? 'Close report' : 'Dismiss report'}
                                        </Button>
                                    </div>
                                )}
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

Reports.layout = {
    breadcrumbs: [{ title: 'Reported Content', href: '/content-reports' }],
};
