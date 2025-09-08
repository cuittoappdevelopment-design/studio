

'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, BookCheck, Users, Wallet, Presentation, Tag, FileBadge, BookCopy, UserPlus, BookUp, UserRoundPlus } from 'lucide-react';
import Link from 'next/link';

export default function ImportsPage() {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold font-headline">Data Imports</h1>
                    <p className="text-muted-foreground mt-1">
                        Bulk import users, results, and other data from Excel files to streamline data entry.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Import Center</CardTitle>
                        <CardDescription>Select a data type to begin the import process.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                            <div className="flex items-center gap-4 flex-grow">
                                <Users className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="font-semibold">Import New Students</p>
                                    <p className="text-sm text-muted-foreground">Upload an Excel (.xlsx) file with new student data.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <Button asChild variant="outline" size="sm" disabled>
                                    <Link href="/admin/dashboard/imports/students">
                                        Import Students <ArrowRight className="ml-2 h-4 w-4" />
                                    </Link>
                                </Button>
                            </div>
                        </div>

                         <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                            <div className="flex items-center gap-4 flex-grow">
                                <UserRoundPlus className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="font-semibold">Import Old Students</p>
                                    <p className="text-sm text-muted-foreground">Sign up students with their existing details and student numbers.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <Button asChild variant="outline" size="sm">
                                    <Link href="/admin/dashboard/imports/old-users">
                                        Import Old Students <ArrowRight className="ml-2 h-4 w-4" />
                                    </Link>
                                </Button>
                            </div>
                        </div>
                        
                         <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                            <div className="flex items-center gap-4 flex-grow">
                                <Wallet className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="font-semibold">Import Student Payments</p>
                                    <p className="text-sm text-muted-foreground">Upload an Excel (.xlsx) file with student payment records.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <Button asChild variant="outline" size="sm">
                                    <Link href="/admin/dashboard/imports/payments">
                                        Import Payments <ArrowRight className="ml-2 h-4 w-4" />
                                    </Link>
                                </Button>
                            </div>
                        </div>

                         <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                            <div className="flex items-center gap-4 flex-grow">
                                <UserPlus className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="font-semibold">Import Payment Allocations & Enrollments</p>
                                    <p className="text-sm text-muted-foreground">Allocate payments and enroll students in classes in one step.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <Button asChild variant="outline" size="sm">
                                    <Link href="/admin/dashboard/imports/payment-allocations">
                                        Import Allocations <ArrowRight className="ml-2 h-4 w-4" />
                                    </Link>
                                </Button>
                            </div>
                        </div>

                         <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                            <div className="flex items-center gap-4 flex-grow">
                                <BookCheck className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="font-semibold">Import Student Results (Single Class)</p>
                                    <p className="text-sm text-muted-foreground">Upload an Excel (.xlsx) file with module results for a specific class.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <Button asChild variant="outline" size="sm">
                                    <Link href="/admin/dashboard/imports/results">
                                        Import Results <ArrowRight className="ml-2 h-4 w-4" />
                                    </Link>
                                </Button>
                            </div>
                        </div>
                        
                         <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                            <div className="flex items-center gap-4 flex-grow">
                                <BookUp className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="font-semibold">Bulk Import Grade Results</p>
                                    <p className="text-sm text-muted-foreground">Upload a single file with results for multiple classes of the same grade.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <Button asChild variant="outline" size="sm">
                                    <Link href="/admin/dashboard/imports/grade-results">
                                        Import Grade Results <ArrowRight className="ml-2 h-4 w-4" />
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                            <div className="flex items-center gap-4 flex-grow">
                                <BookCopy className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="font-semibold">Import Courses</p>
                                    <p className="text-sm text-muted-foreground">Upload an Excel (.xlsx) file with course and price data.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <Button asChild variant="outline" size="sm">
                                    <Link href="/admin/dashboard/imports/courses">
                                        Import Courses <ArrowRight className="ml-2 h-4 w-4" />
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                            <div className="flex items-center gap-4 flex-grow">
                                <Presentation className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="font-semibold">Import Classes</p>
                                    <p className="text-sm text-muted-foreground">Upload an Excel (.xlsx) file with class schedule data.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <Button asChild variant="outline" size="sm">
                                    <Link href="/admin/dashboard/imports/classes">
                                        Import Classes <ArrowRight className="ml-2 h-4 w-4" />
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                            <div className="flex items-center gap-4 flex-grow">
                                <Tag className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="font-semibold">Import Course Prices</p>
                                    <p className="text-sm text-muted-foreground">Upload an Excel (.xlsx) file to bulk add course prices.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <Button asChild variant="outline" size="sm">
                                    <Link href="/admin/dashboard/imports/course-prices">
                                        Import Prices <ArrowRight className="ml-2 h-4 w-4" />
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-4 border rounded-lg gap-4">
                            <div className="flex items-center gap-4 flex-grow">
                                <FileBadge className="h-6 w-6 text-primary" />
                                <div>
                                    <p className="font-semibold">Import PSIRA Report Prices</p>
                                    <p className="text-sm text-muted-foreground">Upload an Excel (.xlsx) file to bulk add PSIRA report prices.</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <Button asChild variant="outline" size="sm">
                                    <Link href="/admin/dashboard/imports/psira-prices">
                                        Import PSIRA Prices <ArrowRight className="ml-2 h-4 w-4" />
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
