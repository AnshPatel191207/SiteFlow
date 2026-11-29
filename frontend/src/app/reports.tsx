import { AccessGuard } from '../components/AccessGuard';
import React, { useCallback, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';
import { NoActiveSite, ScreenHeader, SiteBar } from '../components/common';
import { useSites } from '../context/store';
import { Button, Card, ScreenGradient } from '../components/ui';
import { useAppTheme } from '../context/themeContext';
import type { MonthlyReport } from '../utils/partners';
import { previewHtml } from '../services/pdf';
import { exportReportToExcel, exportSectionToExcel } from '../services/xlsx';
import { showAlert } from '../utils/alerts';
import { toDDMMYYYY, toYYYYMMDD, todayDDMMYYYY } from '../utils/format';

function firstDayOfMonthDDMMYYYY(d = new Date()): string {
  return `01-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}

function exportReport(report: MonthlyReport, fromDateStr: string, toDateStr: string) {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    @page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:12px Arial,sans-serif;color:#162536;padding:16px}
    h1{font-size:26px;margin-bottom:4px;color:#0284c7}h2{font-size:16px;margin:22px 0 6px;break-after:avoid}
    .period{font-size:13px;color:#64748b;margin-bottom:16px}
    table{border-collapse:collapse;width:100%}thead{display:table-header-group}tr{break-inside:avoid}th,td{text-align:left;padding:6px;border-bottom:1px solid #ced7df;overflow-wrap:anywhere}th{color:#315169;background:#f8fafc}
    </style></head><body><h1>${esc(report.site)}</h1><p class="period">Project Report · ${esc(fromDateStr)} to ${esc(toDateStr)}</p>
    <table>${report.metrics.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
    ${report.sections.map(s => `<h2>${esc(s.title)}</h2>${s.rows.length ? `<table><thead><tr>${s.columns.map(c => '<th>' + esc(c) + '</th>').join('')}</tr></thead><tbody>${s.rows.map(r => '<tr>' + r.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('')}</tbody></table>` : '<p>No records.</p>'}`).join('')}</body></html>`;
  return previewHtml(html, `Report_${report.site}_${fromDateStr}_to_${toDateStr}`, { width: 595, height: 842 });
}

function exportSectionPdf(siteName: string, s: MonthlyReport['sections'][number], fromDateStr: string, toDateStr: string) {
  const esc = (str: string) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    @page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:12px Arial,sans-serif;color:#162536;padding:16px}
    h1{font-size:22px;margin-bottom:4px;color:#0284c7}h2{font-size:16px;margin:12px 0 8px}
    .period{font-size:13px;color:#64748b;margin-bottom:14px}
    table{border-collapse:collapse;width:100%}thead{display:table-header-group}tr{break-inside:avoid}th,td{text-align:left;padding:6px;border-bottom:1px solid #ced7df;overflow-wrap:anywhere}th{color:#315169;background:#f8fafc}
    </style></head><body><h1>${esc(siteName)}</h1><p class="period">${esc(s.title)} · ${esc(fromDateStr)} to ${esc(toDateStr)}</p>
    ${s.rows.length ? `<table><thead><tr>${s.columns.map(col => '<th>' + esc(col) + '</th>').join('')}</tr></thead><tbody>${s.rows.map(r => '<tr>' + r.map(cell => '<td>' + esc(cell) + '</td>').join('') + '</tr>').join('')}</tbody></table>` : '<p>No records in this date range.</p>'}</body></html>`;
  const safeTitle = s.title.replace(/[^a-zA-Z0-9_-]/g, '_');
  return previewHtml(html, `Report_${siteName}_${safeTitle}_${fromDateStr}_to_${toDateStr}`, { width: 595, height: 842 });
}

export default function ReportsScreen() {
  return (
    <AccessGuard screen="Reports" screenLabel="Monthly Reports">
      <ReportsScreenContent />
    </AccessGuard>
  );
}

function ReportsScreenContent() {
  const { activeSiteId, activeSite } = useSites();
  return (
    <ScreenGradient>
      <SafeAreaView style={{ flex: 1 }}>
        <ScreenHeader title="Project Reports" subtitle={activeSite?.name} />
        <SiteBar />
        {activeSiteId ? <Reports key={activeSiteId} siteId={activeSiteId} /> : <NoActiveSite />}
      </SafeAreaView>
    </ScreenGradient>
  );
}

function Reports({ siteId }: { siteId: string }) {
  const { colors: c } = useAppTheme();
  const [fromDate, setFromDate] = useState(() => firstDayOfMonthDDMMYYYY());
  const [toDate, setToDate] = useState(() => todayDDMMYYYY());
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [expanded, setExpanded] = useState('');
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  const fromISO = toYYYYMMDD(fromDate);
  const toISO = toYYYYMMDD(toDate);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setReport(null);
      setError('');
      setExpanded('');
      api.monthlyReport(siteId, fromISO, toISO)
        .then((result) => {
          if (active) setReport(result);
        })
        .catch((e) => {
          if (active) setError(String(e));
        });
      return () => {
        active = false;
      };
    }, [siteId, fromISO, toISO, retry])
  );

  const applyPreset = (preset: 'thisMonth' | 'lastMonth' | 'last30' | 'fy' | 'all') => {
    const now = new Date();
    if (preset === 'thisMonth') {
      setFromDate(firstDayOfMonthDDMMYYYY(now));
      setToDate(todayDDMMYYYY());
    } else if (preset === 'lastMonth') {
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
      setFromDate(`01-${String(prev.getMonth() + 1).padStart(2, '0')}-${prev.getFullYear()}`);
      setToDate(`${String(lastDay.getDate()).padStart(2, '0')}-${String(lastDay.getMonth() + 1).padStart(2, '0')}-${lastDay.getFullYear()}`);
    } else if (preset === 'last30') {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      setFromDate(toDDMMYYYY(d));
      setToDate(todayDDMMYYYY());
    } else if (preset === 'fy') {
      const currentYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
      setFromDate(`01-04-${currentYear}`);
      setToDate(`31-03-${currentYear + 1}`);
    } else if (preset === 'all') {
      setFromDate('01-01-2020');
      setToDate(todayDDMMYYYY());
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}>
      {/* Date Range Picker Filter */}
      <Card style={{ gap: 10, padding: 14 }}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: c.text }}>📅 Filter Report by Date Range</Text>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, color: c.subtext, marginBottom: 4 }}>From Date (DD-MM-YYYY)</Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: c.hairline,
                borderRadius: 8,
                padding: 8,
                color: c.text,
                fontSize: 13,
                backgroundColor: c.cardSolid,
              }}
              value={fromDate}
              onChangeText={setFromDate}
              placeholder="01-01-2024"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, color: c.subtext, marginBottom: 4 }}>To Date (DD-MM-YYYY)</Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: c.hairline,
                borderRadius: 8,
                padding: 8,
                color: c.text,
                fontSize: 13,
                backgroundColor: c.cardSolid,
              }}
              value={toDate}
              onChangeText={setToDate}
              placeholder="31-12-2024"
            />
          </View>
        </View>

        {/* Quick Presets */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
          {[
            { label: 'This Month', key: 'thisMonth' as const },
            { label: 'Last Month', key: 'lastMonth' as const },
            { label: 'Last 30 Days', key: 'last30' as const },
            { label: 'Financial Year', key: 'fy' as const },
            { label: 'All Time', key: 'all' as const },
          ].map((p) => (
            <TouchableOpacity
              key={p.key}
              onPress={() => applyPreset(p.key)}
              style={{
                paddingVertical: 4,
                paddingHorizontal: 8,
                borderRadius: 6,
                backgroundColor: c.cardSolid,
                borderWidth: 1,
                borderColor: c.hairline,
              }}
            >
              <Text style={{ fontSize: 11, color: c.text, fontWeight: '600' }}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
          <Button
            small
            icon="document-text-outline"
            title="Export PDF"
            disabled={!report}
            onPress={() => {
              if (report) exportReport(report, fromDate, toDate).catch((e) => showAlert('Export failed', String(e)));
            }}
          />
          <Button
            small
            variant="outline"
            icon="grid-outline"
            title="Export Excel"
            disabled={!report}
            onPress={() => {
              if (report) exportReportToExcel(report, fromDate, toDate).catch((e) => showAlert('Export failed', String(e)));
            }}
          />
        </View>
      </Card>

      {!report &&
        (error ? (
          <Card>
            <Text style={{ color: c.danger }}>{error}</Text>
            <Button title="Retry" onPress={() => setRetry((r) => r + 1)} />
          </Card>
        ) : (
          <Text style={{ color: c.subtext, textAlign: 'center', marginTop: 10 }}>Loading report for {fromDate} to {toDate}…</Text>
        ))}

      {report && (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {report.metrics.map(([label, value]) => (
              <View
                key={label}
                style={{
                  flexGrow: 1,
                  flexBasis: 145,
                  padding: 14,
                  borderRadius: 12,
                  backgroundColor: c.cardSolid,
                }}
              >
                <Text style={{ color: c.subtext, fontSize: 12 }}>{label}</Text>
                <Text style={{ color: c.text, fontWeight: '700', fontSize: 21 }}>{value}</Text>
              </View>
            ))}
          </View>

          {report.sections.map((s) => (
            <Card key={s.title} style={{ padding: 12, gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ expanded: expanded === s.title }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}
                  onPress={() => setExpanded(expanded === s.title ? '' : s.title)}
                >
                  <Text style={{ color: c.text, fontSize: 15, fontWeight: '600', flex: 1 }}>{s.title}</Text>
                  <Text style={{ color: c.subtext }}>{s.rows.length}</Text>
                  <Ionicons name={expanded === s.title ? 'chevron-up' : 'chevron-down'} size={16} color={c.subtext} />
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Export ${s.title} as PDF`}
                  onPress={() => {
                    exportSectionPdf(report.site, s, fromDate, toDate).catch((e) => showAlert('Export failed', String(e)));
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingVertical: 5,
                    paddingHorizontal: 8,
                    borderRadius: 6,
                    backgroundColor: c.cardSolid,
                    borderWidth: 1,
                    borderColor: c.hairline,
                  }}
                >
                  <Ionicons name="document-text-outline" size={13} color={c.accent} />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: c.accent }}>PDF</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Export ${s.title} as Excel`}
                  onPress={() => {
                    exportSectionToExcel(report.site, s, fromDate, toDate).catch((e) => showAlert('Export failed', String(e)));
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingVertical: 5,
                    paddingHorizontal: 8,
                    borderRadius: 6,
                    backgroundColor: c.cardSolid,
                    borderWidth: 1,
                    borderColor: c.hairline,
                  }}
                >
                  <Ionicons name="grid-outline" size={13} color="#059669" />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#059669' }}>Excel</Text>
                </TouchableOpacity>
              </View>
              {expanded === s.title &&
                (!s.rows.length ? (
                  <Text style={{ color: c.subtext }}>No records in this date range.</Text>
                ) : (
                  <ScrollView horizontal>
                    <View>
                      {[s.columns, ...s.rows].map((r, i) => (
                        <View key={i} style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: c.hairline }}>
                          {r.map((v, j) => (
                            <Text
                              key={j}
                              style={{
                                width: 130,
                                padding: 6,
                                color: i ? c.text : c.subtext,
                                fontWeight: i ? '400' : '700',
                              }}
                            >
                              {v}
                            </Text>
                          ))}
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                ))}
            </Card>
          ))}
        </>
      )}
    </ScrollView>
  );
}
