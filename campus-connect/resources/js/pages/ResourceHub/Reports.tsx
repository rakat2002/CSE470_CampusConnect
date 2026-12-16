import { Head, Link, router } from '@inertiajs/react';
import { PageError, ResourceHubNav } from '@/components/resource-hub-nav';
import { Button } from '@/components/ui/button';

interface Report {
    id: number;
    reason: string;
    reported_by: string | null;
    created_at: string;
    type: 'resource' | 'question' | 'reply' | 'gallery_item' | 'newsletter_article' | 'food_seller' | 'food_item' | 'collaboration_post' | false;
    target_exists: boolean;
    is_own_content: boolean;
    target_hidden: boolean;
    target_text: string;
    target_link: string | null;
}

interface Props {
    reports: Report[];
}

const typeLabel: Record<string, string> = {
    resource: 'Resource',
    question: 'Question',
    reply: 'Reply',
    gallery_item: 'Gallery item',
    newsletter_article: 'Newsletter article',
    food_seller: 'Food seller',
    food_item: 'Food listing',
    collaboration_post: 'Collaboration post',
};

export default function Reports({ reports }: Props) {
    function hide(id: number) {
        router.patch(`/content-reports/${id}/hide`, {}, { preserveScroll: true });
    }

    function dismiss(id: number) {
        router.patch(`/content-reports/${id}/dismiss`, {}, { preserveScroll: true });
    }

    return (
        <>
            <Head title="Reported Content" />

            <div className="p-6">
                <h1 className="mb-4 text-2xl font-bold">Academic Resource and Help Hub</h1>
                <ResourceHubNav active="reports" isAdmin={true} />
                <PageError keys={['report']} />

                <h2 className="mb-4 text-xl font-semibold">Pending Reports ({reports.length})</h2>

                {reports.length === 0 ? (
                    <p className="py-6 text-center text-gray-500">No pending reports.</p>
                ) : (
                    <div className="grid gap-3">
                        {reports.map((report) => (
                            <div key={report.id} className="rounded-lg border p-4">
                                <p className="text-sm text-gray-500">
                                    {(report.type && typeLabel[report.type]) || 'Content'} · reported by {report.reported_by ?? 'Unknown'} ·{' '}
                                    {new Date(report.created_at).toLocaleString()}
                                </p>

                                <p className="mt-1 font-medium">
                                    {report.target_link ? (
                                        <Link href={report.target_link} className="underline">
                                            {report.target_text}
                                        </Link>
                                    ) : (
                                        report.target_text
                                    )}
                                    {report.target_hidden && (
                                        <span className="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">Already hidden</span>
                                    )}
                                </p>

                                <p className="mt-1 text-sm">
                                    <span className="font-medium">Reason:</span> {report.reason}
                                </p>

                                {report.is_own_content ? (
                                    <p className="mt-3 text-sm text-muted-foreground">This report is about your own content, so another admin must review it.</p>
                                ) : (
                                <div className="mt-3 flex gap-2">
                                    {report.target_exists && (
                                        <Button size="sm" variant="destructive" onClick={() => hide(report.id)}>
                                            Hide content
                                        </Button>
                                    )}
                                    <Button size="sm" variant="outline" onClick={() => dismiss(report.id)}>
                                        Dismiss report
                                    </Button>
                                </div>
                                )}
                            </div>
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
