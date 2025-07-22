
'use server';

import { getPsiraPriceById } from '../../actions';
import EditPsiraPriceForm from '@/components/admin/edit-psira-price-form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default async function EditPsiraPricePage({ params }: { params: { id: string } }) {
    const price = await getPsiraPriceById(params.id);

    if (!price) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                 <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/psira-prices">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to PSIRA Report Pricing
                        </Link>
                    </Button>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>Price Not Found</CardTitle>
                        <CardDescription>The price you are trying to edit does not exist.</CardDescription>
                    </CardHeader>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/psira-prices">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Price History
                        </Link>
                    </Button>
                </div>

                <div>
                    <h1 className="text-3xl font-bold font-headline">Edit PSIRA Report Price</h1>
                    <p className="text-muted-foreground mt-1">
                        Editing price entry.
                    </p>
                </div>

                <EditPsiraPriceForm price={price} />
            </div>
        </div>
    );
}
