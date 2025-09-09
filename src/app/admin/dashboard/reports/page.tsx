

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, ArrowRight, ScanLine, FileBadge, Star } from 'lucide-react';
import Link from 'next/link';

export default function ReportsPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold font-headline">Report Documents</h1>
          <p className="text-muted-foreground mt-1">
            Generate and view various reports and documents for your institution.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-6 w-6" />
              Document Center
            </CardTitle>
            <CardDescription>
              Select a document type to generate or manage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                <div className="flex items-center gap-4 flex-grow">
                    <FileBadge className="h-6 w-6 text-primary" />
                    <div>
                        <p className="font-semibold">PSIRA Submissions Report</p>
                        <p className="text-sm text-muted-foreground">View a summary of all student course results submitted to PSIRA.</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/admin/dashboard/reports/psira-submissions-report">
                            View Report <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>
                </div>
            </div>
             <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                <div className="flex items-center gap-4 flex-grow">
                    <FileBadge className="h-6 w-6 text-primary" />
                    <div>
                        <p className="font-semibold">Accounts Payable Report</p>
                        <p className="text-sm text-muted-foreground">View all outstanding and paid liabilities for student enrollments.</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/admin/dashboard/reports/accounts-payable">
                            View Report <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>
                </div>
            </div>
             <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                <div className="flex items-center gap-4 flex-grow">
                    <Star className="h-6 w-6 text-primary" />
                    <div>
                        <p className="font-semibold">App Ratings Report</p>
                        <p className="text-sm text-muted-foreground">View aggregated user ratings for the application.</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/admin/dashboard/reports/app-ratings">
                            View Report <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>
                </div>
            </div>
             <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                <div className="flex items-center gap-4 flex-grow">
                    <ScanLine className="h-6 w-6 text-primary" />
                    <div>
                        <p className="font-semibold">Sample Report Documents</p>
                        <p className="text-sm text-muted-foreground">Upload and manage scanned sample documents.</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                    <Button asChild variant="outline" size="sm">
                        <Link href="/admin/dashboard/reports/sample-documents">
                            Manage <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>
                </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
