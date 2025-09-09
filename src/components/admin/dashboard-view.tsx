

'use client';

import { useState, useEffect } from 'react';
import { getDashboardStats, type DashboardStats } from '@/app/admin/dashboard/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, Building, BookCopy, Presentation, Star, ArrowRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Legend, LabelList } from "recharts"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { format, parseISO } from 'date-fns';
import { Progress } from '../ui/progress';
import { Button } from '../ui/button';
import Link from 'next/link';

const gradeColors: { [key: string]: string } = {
  E: "hsl(var(--chart-1))",
  D: "hsl(var(--chart-2))",
  C: "hsl(var(--chart-3))",
  B: "hsl(var(--chart-4))",
  A: "hsl(var(--chart-5))",
  AR: "hsl(var(--foreground))",
  Other: "hsl(var(--muted-foreground))",
};

const chartConfig = {
  enrolled: { label: "Enrolled" },
  available: { label: "Available" },
  E: { label: "Grade E", color: gradeColors.E },
  D: { label: "Grade D", color: gradeColors.D },
  C: { label: "Grade C", color: gradeColors.C },
  B: { label: "Grade B", color: gradeColors.B },
  A: { label: "Grade A", color: gradeColors.A },
  AR: { label: "Armed Response", color: gradeColors.AR },
  Other: { label: "Other", color: gradeColors.Other },
} satisfies ChartConfig;


function StatCardSkeleton() {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-4" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-8 w-12" />
            </CardContent>
        </Card>
    );
}

function ChartSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-4 w-3/4 mt-2" />
            </CardHeader>
            <CardContent>
                 <Skeleton className="h-64 w-full" />
            </CardContent>
        </Card>
    )
}

const CustomTick = (props: any) => {
    const { x, y, payload, data } = props;
    
    if (!payload || typeof payload.value === 'undefined') {
        return null;
    }
    
    // Find the corresponding chart data entry using the payload value (which is the dataKey 'name')
    const dataEntry = data.find((entry: any) => entry.name === payload.value);
    
    if (!dataEntry) {
        return null;
    }

    const { grade, startDate } = dataEntry;

    if (!startDate) {
        return null;
    }

    const formattedDate = format(parseISO(startDate), 'dd MMM');
    return (
      <g transform={`translate(${x},${y})`}>
        <text x={0} y={0} dy={16} textAnchor="middle" fill="#666" fontSize={12}>
          <tspan x="0" dy="0">{grade}</tspan>
          <tspan x="0" dy="15">{formattedDate}</tspan>
        </text>
      </g>
    );
};

export default function DashboardView() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            setLoading(true);
            const data = await getDashboardStats();
            setStats(data);
            setLoading(false);
        }
        fetchStats();
    }, []);

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                </div>
                 <ChartSkeleton />
                 <ChartSkeleton />
            </div>
        );
    }
    
    return (
        <div className="space-y-8">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.totalStudents ?? 0}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
                        <Building className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.totalEmployees ?? 0}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Courses</CardTitle>
                        <BookCopy className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.totalCourses ?? 0}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Active Classes</CardTitle>
                        <Presentation className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.activeClasses ?? 0}</div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                 <Card>
                    <CardHeader>
                        <div className="flex justify-between items-start">
                            <div>
                                <CardTitle>App Ratings</CardTitle>
                                <CardDescription>Aggregated user ratings for the app.</CardDescription>
                            </div>
                             <Button asChild variant="outline" size="sm">
                                <Link href="/admin/dashboard/reports/app-ratings">
                                    View Full Report <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {(stats?.appRatings && stats.appRatings.length > 0) ? (
                            stats.appRatings.map(rating => {
                                const percentage = (rating.average / 5) * 100;
                                return (
                                    <div key={rating.criterionId}>
                                        <div className="flex justify-between items-center mb-1 text-sm">
                                            <h4 className="font-medium">{rating.name}</h4>
                                            <div className="flex items-center gap-2 font-semibold">
                                                <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                                                <span>{rating.average.toFixed(2)}</span>
                                                <span className="text-xs text-muted-foreground">({rating.count})</span>
                                            </div>
                                        </div>
                                        <Progress value={percentage} />
                                    </div>
                                )
                            })
                        ) : (
                            <div className="text-center py-8 text-muted-foreground">
                                <p>No app ratings submitted yet.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Yearly Enrollment by Grade</CardTitle>
                        <CardDescription>Total number of students enrolled each year, broken down by grade.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {(stats?.yearlyEnrollmentByGrade && stats.yearlyEnrollmentByGrade.length > 0) ? (
                            <ChartContainer config={chartConfig} className="h-72 w-full">
                                <BarChart data={stats.yearlyEnrollmentByGrade} accessibilityLayer>
                                    <CartesianGrid vertical={false} />
                                    <XAxis
                                        dataKey="year"
                                        tickLine={false}
                                        tickMargin={10}
                                        axisLine={false}
                                    />
                                    <YAxis />
                                    <ChartTooltip
                                        cursor={false}
                                        content={<ChartTooltipContent indicator="dot" />}
                                    />
                                    <Legend />
                                    <Bar dataKey="E" stackId="a" fill={gradeColors.E} radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="D" stackId="a" fill={gradeColors.D} />
                                    <Bar dataKey="C" stackId="a" fill={gradeColors.C} />
                                    <Bar dataKey="B" stackId="a" fill={gradeColors.B} />
                                    <Bar dataKey="A" stackId="a" fill={gradeColors.A} />
                                    <Bar dataKey="AR" stackId="a" fill={gradeColors.AR} />
                                    <Bar dataKey="Other" stackId="a" fill={gradeColors.Other} />
                                </BarChart>
                            </ChartContainer>
                        ) : (
                            <div className="text-center py-12 text-muted-foreground">
                                <p>No yearly enrollment data to display.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

             <Card>
                <CardHeader>
                    <CardTitle>Class Enrollment Status</CardTitle>
                    <CardDescription>Each bar represents a class, showing enrolled students vs. available spots.</CardDescription>
                </CardHeader>
                <CardContent>
                    {(stats?.classEnrollment && stats.classEnrollment.length > 0) ? (
                        <ChartContainer config={chartConfig} className="h-[20rem] w-full">
                            <BarChart data={stats.classEnrollment} accessibilityLayer barSize={20}>
                                <CartesianGrid vertical={false} />
                                <XAxis
                                    dataKey="name"
                                    tickLine={false}
                                    tickMargin={10}
                                    axisLine={false}
                                    tick={<CustomTick data={stats.classEnrollment}/>}
                                    height={50}
                                    interval={0}
                                />
                                <YAxis />
                                <ChartTooltip 
                                    content={({ active, payload }) => {
                                      if (active && payload && payload.length) {
                                        const data = payload[0].payload;
                                        return (
                                          <div className="rounded-lg border bg-background p-2 shadow-sm">
                                            <div className="grid grid-cols-2 gap-2">
                                              <div className="flex flex-col">
                                                <span className="text-[0.70rem] uppercase text-muted-foreground">Class</span>
                                                <span className="font-bold">{data.name}</span>
                                              </div>
                                              <div className="flex flex-col">
                                                <span className="text-[0.70rem] uppercase text-muted-foreground">Dates</span>
                                                <span className="font-bold text-muted-foreground">
                                                  {format(parseISO(data.startDate), "dd MMM")} - {format(parseISO(data.endDate), "dd MMM")}
                                                </span>
                                              </div>
                                              <div className="flex flex-col">
                                                <span className="text-[0.70rem] uppercase text-muted-foreground">Enrolled</span>
                                                <span className="font-bold">{data.enrolled}</span>
                                              </div>
                                               <div className="flex flex-col">
                                                <span className="text-[0.70rem] uppercase text-muted-foreground">Available</span>
                                                <span className="font-bold">{data.available}</span>
                                              </div>
                                            </div>
                                          </div>
                                        )
                                      }
                                      return null
                                    }} 
                                    cursor={{ fill: 'hsl(var(--muted))' }}
                                />
                                <Bar dataKey="enrolled" stackId="a" radius={[0, 0, 4, 4]}>
                                     {stats.classEnrollment.map((entry, index) => (
                                        <YAxis key={`cell-${index}`} fill={gradeColors[entry.grade] || gradeColors.Other} />
                                    ))}
                                    <LabelList dataKey="enrolled" position="insideTop" offset={10} className="fill-background" fontSize={12} />
                                </Bar>
                                <Bar dataKey="available" stackId="a" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ChartContainer>
                    ) : (
                         <div className="text-center py-12 text-muted-foreground">
                            <p>No class enrollment data available to display.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
