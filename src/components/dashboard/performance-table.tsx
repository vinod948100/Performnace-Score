
'use client';

import type { PagePerformance, NetworkPerformance } from '@/lib/types';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ScoreBadge } from './score-badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ArrowRight,
  Blocks,
  ExternalLink,
  GanttChart,
  BookOpen,
  ShoppingBag,
  Workflow,
  Building,
  Gauge,
  Smartphone,
  Laptop,
  Timer,
  StretchHorizontal,
  ArrowUpDown,
  ChevronDown,
} from 'lucide-react';
import Link from 'next/link';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useState, useMemo } from 'react';

interface PerformanceTableProps {
  data: PagePerformance[];
  uniquePages: string[];
  selectedPage: string | 'all';
  onPageChange: (value: string | 'all') => void;
}

function VitalsRow({ performance, deviceType }: { performance: NetworkPerformance | undefined, deviceType: 'mobile' | 'desktop' }) {
  if (!performance) {
    // Render empty cells if performance data is not available
    return Array(10).fill(null).map((_, index) => <TableCell key={index} className="text-center">-</TableCell>);
  }

  const { fourG, fast3g } = performance;

  return (
    <>
      <TableCell className="text-center align-middle">
        <ScoreBadge
          score={fourG?.performanceScore}
          metricType="performance"
          deviceType={deviceType}
        />
      </TableCell>
      <TableCell className="text-center tabular-nums align-middle">
        {fourG?.fcp !== undefined && fourG?.fcp !== null ? (
          <ScoreBadge
            score={fourG.fcp}
            metricType="fcp"
            deviceType={deviceType}
          />
        ) : ('-')}
      </TableCell>
      <TableCell className="text-center tabular-nums align-middle">
        {fourG?.lcp !== undefined && fourG?.lcp !== null ? (
          <ScoreBadge
            score={fourG.lcp}
            metricType="lcp"
            deviceType={deviceType}
          />
        ) : ('-')}
      </TableCell>
      <TableCell className="text-center tabular-nums align-middle">
        {fourG?.tbt !== undefined && fourG?.tbt !== null ? (
          <ScoreBadge
            score={fourG.tbt}
            metricType="tbt"
            deviceType={deviceType}
          />
        ) : ('-')}
      </TableCell>
      <TableCell className="text-center tabular-nums align-middle">
        {fourG?.cls !== undefined && fourG?.cls !== null ? (
          <ScoreBadge
            score={fourG.cls}
            metricType="cls"
            deviceType={deviceType}
          />
        ) : ('-')}
      </TableCell>
      <TableCell className="text-center align-middle">
        <ScoreBadge
          score={fast3g?.performanceScore}
          metricType="performance"
          deviceType={deviceType}
        />
      </TableCell>
      <TableCell className="text-center tabular-nums align-middle">
        {fast3g?.fcp !== undefined && fast3g?.fcp !== null ? (
          <ScoreBadge score={fast3g.fcp} metricType="fcp" deviceType={deviceType} />
        ) : ('-')}
      </TableCell>
      <TableCell className="text-center tabular-nums align-middle">
        {fast3g?.lcp !== undefined && fast3g?.lcp !== null ? (
          <ScoreBadge score={fast3g.lcp} metricType="lcp" deviceType={deviceType} />
        ) : ('-')}
      </TableCell>
      <TableCell className="text-center tabular-nums align-middle">
        {fast3g?.tbt !== undefined && fast3g?.tbt !== null ? (
          <ScoreBadge score={fast3g.tbt} metricType="tbt" deviceType={deviceType} />
        ) : ('-')}
      </TableCell>
      <TableCell className="text-center tabular-nums align-middle">
        {fast3g?.cls !== undefined && fast3g?.cls !== null ? (
          <ScoreBadge score={fast3g.cls} metricType="cls" deviceType={deviceType} />
        ) : ('-')}
      </TableCell>
    </>
  );
}

function VitalsHeader() {
  const vitals = [
    { icon: Gauge, label: 'Performance Score', unit: '' },
    { icon: Timer, label: 'First Contentful Paint', unit: '(s)' },
    { icon: ArrowRight, label: 'Largest Contentful Paint', unit: '(s)' },
    { icon: Blocks, label: 'Total Blocking Time', unit: '(ms)' },
    { icon: StretchHorizontal, label: 'Cumulative Layout Shift', unit: '' },
  ];

  return (
    <>
      {vitals.map((vital, index) => (
        <TableHead key={`4g-header-${index}`} className="text-center">
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex cursor-help items-center justify-center gap-2">
                <vital.icon className="h-4 w-4" />
                <span>{vital.label.split(' ').map(w => w[0]).join('')}</span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>{vital.label} (4G)</p>
            </TooltipContent>
          </Tooltip>
        </TableHead>
      ))}
      {vitals.map((vital, index) => (
        <TableHead key={`3g-header-${index}`} className="text-center border-l">
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex cursor-help items-center justify-center gap-2">
                <vital.icon className="h-4 w-4" />
                <span>{vital.label.split(' ').map(w => w[0]).join('')}</span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>{vital.label} (Fast 3G)</p>
            </TooltipContent>
          </Tooltip>
        </TableHead>
      ))}
    </>
  );
}

export function PerformanceTable({ data, uniquePages, selectedPage, onPageChange }: PerformanceTableProps) {
  const [sortColumn, setSortColumn] = useState<keyof PagePerformance | 'lastUpdated'>('lastUpdated');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  
  const sortedData = useMemo(() => {
    if (!sortColumn || !sortDirection) return data;

    return [...data].sort((a, b) => {
      let aValue, bValue;

      if (sortColumn === 'lastUpdated') {
        aValue = new Date(a.lastUpdated).getTime();
        bValue = new Date(b.lastUpdated).getTime();
      } else {
        aValue = a[sortColumn];
        bValue = b[sortColumn];
      }

      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;
      
      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, sortColumn, sortDirection]);

  const handleSort = (column: keyof PagePerformance | 'lastUpdated') => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const getSortIndicator = (column: keyof PagePerformance | 'lastUpdated') => {
    if (sortColumn === column) {
      return sortDirection === 'asc' ? '▲' : '▼';
    }
    return <ArrowUpDown className="h-4 w-4" />;
  };

  const renderTableContent = (deviceType: 'mobile' | 'desktop') => (
    <div className="overflow-x-auto rounded-lg border mt-2">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead rowSpan={2} className="min-w-[200px] font-bold align-bottom">
                Page
            </TableHead>
            <TableHead
              rowSpan={2}
              className="font-bold cursor-pointer align-bottom"
              onClick={() => handleSort('lastUpdated')}
            >
              <div className="flex items-center gap-1">
                Last Updated {getSortIndicator('lastUpdated')}
              </div>
            </TableHead>
            <TableHead colSpan={5} className="text-center font-bold text-lg border-r">4G</TableHead>
            <TableHead colSpan={5} className="text-center font-bold text-lg">Fast 3G</TableHead>
          </TableRow>
          <TableRow>
            <VitalsHeader />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedData.map((page) => (
            <TableRow key={page.id + '-' + deviceType}>
              <TableCell className="font-medium">
                <div className="flex flex-col">
                  <span className="font-bold">{page.reportPath}</span>
                  <Link
                    href={page.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {page.url}
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </TableCell>
              <TableCell>
                {new Date(page.lastUpdated).toLocaleString()}
              </TableCell>
              <VitalsRow performance={page[deviceType]} deviceType={deviceType} />
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <TooltipProvider>
      <Tabs defaultValue="mobile">
        <div className="mb-4 flex flex-col md:flex-row md:items-center justify-between">
          <div className="flex flex-col md:flex-row gap-4">
            <Select onValueChange={onPageChange} value={selectedPage}>
              <SelectTrigger className="w-full md:w-[300px]">
                <SelectValue placeholder="Select Page" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Pages</SelectItem>
                {uniquePages.map((path) => (
                  <SelectItem key={path} value={path}>
                    {path}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <TabsList className="grid w-full grid-cols-2 md:w-96">
            <TabsTrigger value="mobile">
              <Smartphone className="mr-2 h-4 w-4" /> Mobile
            </TabsTrigger>
            <TabsTrigger value="desktop">
              <Laptop className="mr-2 h-4 w-4" /> Desktop
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="mobile">
          {renderTableContent('mobile')}
        </TabsContent>
        <TabsContent value="desktop">
          {renderTableContent('desktop')}
        </TabsContent>
      </Tabs>
    </TooltipProvider>
  );
}