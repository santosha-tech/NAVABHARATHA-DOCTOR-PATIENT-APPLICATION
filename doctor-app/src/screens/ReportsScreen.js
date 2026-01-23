import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import ScreenWrapper from '../components/ScreenWrapper';
import Header from '../components/Header';
import { colors } from '../utils/colors';
import { getDoctorReports } from '../api';
import { useDoctorAuth } from '../contexts/DoctorAuthContext';
import Svg, { Rect, Circle, G, Text as SvgText, Path, Defs, LinearGradient, Stop } from 'react-native-svg';

const screenWidth = Dimensions.get('window').width;

const ReportsScreen = ({ navigation, route }) => {
    const { doctor } = useDoctorAuth();
    const { view } = route.params || {}; // Get view param (Daily, Weekly, etc)
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchReports();
    }, []);

    const fetchReports = async () => {
        try {
            setLoading(true);
            const reportData = await getDoctorReports(doctor.doctorId);
            setData(reportData);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={{ marginTop: 10, color: colors.textMuted }}>Loading Analytics...</Text>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.center}>
                <Text style={{ color: colors.error }}>{error}</Text>
                <TouchableOpacity onPress={fetchReports} style={styles.retryBtn}>
                    <Text style={{ color: '#fff' }}>Retry</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <ScreenWrapper backgroundColor="#E0F2F1" statusBarColor="#006A6A">
            <Header
                title="Reports & Analytics"
                showBack
                navigation={navigation}
                backgroundColor="#E0F2F1"
                textColor="#006A6A"
            />
            <ScrollView contentContainerStyle={styles.container}>

                {/* 1. Daily Report (Pie Chart-ish or Stats Grid) */}
                {/* 1. Daily Report (The Day Ring - Donut Chart) */}
                {(!view || view === 'Daily') && (
                    <View style={[styles.card, { borderLeftColor: colors.primary }]}>
                        <Text style={styles.cardTitle}>📊 Daily Report</Text>

                        {data.daily.Total > 0 ? (
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                {/* Donut Chart */}
                                <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                                    <Svg height="120" width="120" viewBox="0 0 120 120">
                                        {(() => {
                                            const { Completed, Waiting, Cancelled, Total } = data.daily;
                                            const r = 50;
                                            const cx = 60;
                                            const cy = 60;
                                            const c = 2 * Math.PI * r;

                                            const completedLen = (Completed / Total) * c;
                                            const waitingLen = (Waiting / Total) * c;
                                            const cancelledLen = (Cancelled / Total) * c;

                                            // Offsets (rotate -90deg to start from top)
                                            const startAngleOffset = c * 0.25;

                                            return (
                                                <>
                                                    {/* Background Circle */}
                                                    <Circle cx={cx} cy={cy} r={r} stroke="#F3F4F6" strokeWidth="12" fill="none" />

                                                    {/* Completed Segment (Green) */}
                                                    {Completed > 0 && (
                                                        <Circle
                                                            cx={cx} cy={cy} r={r}
                                                            stroke={colors.success}
                                                            strokeWidth="12"
                                                            fill="none"
                                                            strokeDasharray={`${completedLen} ${c}`}
                                                            strokeDashoffset={startAngleOffset}
                                                            strokeLinecap="round"
                                                        />
                                                    )}

                                                    {/* Waiting Segment (Orange) */}
                                                    {Waiting > 0 && (
                                                        <Circle
                                                            cx={cx} cy={cy} r={r}
                                                            stroke={colors.warning}
                                                            strokeWidth="12"
                                                            fill="none"
                                                            strokeDasharray={`${waitingLen} ${c}`}
                                                            strokeDashoffset={startAngleOffset - completedLen}
                                                            strokeLinecap="round"
                                                        />
                                                    )}

                                                    {/* Cancelled Segment (Red) */}
                                                    {Cancelled > 0 && (
                                                        <Circle
                                                            cx={cx} cy={cy} r={r}
                                                            stroke={colors.error}
                                                            strokeWidth="12"
                                                            fill="none"
                                                            strokeDasharray={`${cancelledLen} ${c}`}
                                                            strokeDashoffset={startAngleOffset - completedLen - waitingLen}
                                                            strokeLinecap="round"
                                                        />
                                                    )}
                                                </>
                                            );
                                        })()}
                                        {/* Center Text */}
                                        <SvgText x="60" y="65" fontSize="24" fontWeight="bold" fill={colors.textMain} textAnchor="middle">
                                            {data.daily.Total}
                                        </SvgText>
                                    </Svg>
                                </View>

                                {/* Legend/Stats */}
                                <View style={{ flex: 1, marginLeft: 20, gap: 12 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.success }} />
                                            <Text style={{ color: colors.textMain }}>Done</Text>
                                        </View>
                                        <Text style={{ fontWeight: 'bold' }}>{data.daily.Completed}</Text>
                                    </View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.warning }} />
                                            <Text style={{ color: colors.textMain }}>Waiting</Text>
                                        </View>
                                        <Text style={{ fontWeight: 'bold' }}>{data.daily.Waiting}</Text>
                                    </View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.error }} />
                                            <Text style={{ color: colors.textMain }}>Cancel</Text>
                                        </View>
                                        <Text style={{ fontWeight: 'bold' }}>{data.daily.Cancelled}</Text>
                                    </View>
                                </View>
                            </View>
                        ) : (
                            <Text style={styles.noData}>No appointments for today</Text>
                        )}
                    </View>
                )}

                {/* 2. Weekly Trends (Growth Vision: This Week vs Last Week) */}
                {(!view || view === 'Weekly') && (
                    <View style={[styles.card, { borderLeftColor: colors.secondary }]}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
                            <Text style={styles.cardTitle}>📈 Weekly Trends</Text>
                            <View style={{ flexDirection: 'row', gap: 12 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} />
                                    <Text style={{ fontSize: 10, color: colors.textMuted }}>This Week</Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#9CA3AF', borderStyle: 'dashed', borderWidth: 1 }} />
                                    <Text style={{ fontSize: 10, color: colors.textMuted }}>Last Week</Text>
                                </View>
                            </View>
                        </View>

                        {data.weekly && data.weekly.current ? (
                            <View style={{ height: 180, justifyContent: 'center' }}>
                                {(() => {
                                    const current = data.weekly.current;
                                    const previous = data.weekly.previous;

                                    // Find global max for scaling
                                    const maxVal = Math.max(
                                        ...current.map(d => d.value),
                                        ...previous.map(d => d.value),
                                        1 // Avoid div by zero
                                    );

                                    const H = 150; // Chart Height
                                    const W = screenWidth - 80; // Chart Width (approx)
                                    const step = W / (current.length - 1);

                                    // Path Generator: Smooth Bezier Curve (Catmull-Rom to Cubic Bezier)
                                    const makeSmoothPath = (dataset) => {
                                        if (dataset.length === 0) return "";

                                        const points = dataset.map((d, i) => ({
                                            x: i * step,
                                            y: H - (d.value / maxVal) * H
                                        }));

                                        let path = `M ${points[0].x} ${points[0].y}`;

                                        for (let i = 0; i < points.length - 1; i++) {
                                            const p0 = points[i === 0 ? 0 : i - 1];
                                            const p1 = points[i];
                                            const p2 = points[i + 1];
                                            const p3 = points[i + 2] || p2;

                                            const cp1x = p1.x + (p2.x - p0.x) / 6;
                                            const cp1y = p1.y + (p2.y - p0.y) / 6;

                                            const cp2x = p2.x - (p3.x - p1.x) / 6;
                                            const cp2y = p2.y - (p3.y - p1.y) / 6;

                                            path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
                                        }
                                        return path;
                                    };

                                    return (
                                        <View>
                                            <Svg height={H + 20} width={W} style={{ overflow: 'visible' }}>
                                                {/* Grid Lines */}
                                                {[0, 0.5, 1].map(t => (
                                                    <Rect
                                                        key={t}
                                                        x="0"
                                                        y={H * t}
                                                        width={W}
                                                        height="1"
                                                        fill="#E5E7EB"
                                                        opacity="0.5"
                                                    />
                                                ))}

                                                {/* Previous Week Path (Dashed) */}
                                                <Path
                                                    d={makeSmoothPath(previous)}
                                                    fill="none"
                                                    stroke="#9CA3AF"
                                                    strokeWidth="2"
                                                    strokeDasharray="5, 5"
                                                    opacity="0.6"
                                                />

                                                {/* Current Week Path (Solid + Glow) */}
                                                {/* Glow Outline (Shadow) */}
                                                <Path
                                                    d={makeSmoothPath(current)}
                                                    fill="none"
                                                    stroke={colors.primary}
                                                    strokeWidth="6"
                                                    strokeOpacity="0.15"
                                                />
                                                {/* Main Line */}
                                                <Path
                                                    d={makeSmoothPath(current)}
                                                    fill="none"
                                                    stroke={colors.primary}
                                                    strokeWidth="3"
                                                    strokeLinecap="round"
                                                />

                                                {/* Dots for Current Week */}
                                                {current.map((d, i) => {
                                                    const x = i * step;
                                                    const y = H - (d.value / maxVal) * H;
                                                    return (
                                                        <Circle
                                                            key={i}
                                                            cx={x}
                                                            cy={y}
                                                            r="4"
                                                            fill={colors.cardBackground}
                                                            stroke={colors.primary}
                                                            strokeWidth="2"
                                                        />
                                                    );
                                                })}

                                                {/* X-Axis Labels */}
                                                {current.map((d, i) => (
                                                    <SvgText
                                                        key={i}
                                                        x={i * step}
                                                        y={H + 20}
                                                        fontSize="10"
                                                        fill={colors.textMuted}
                                                        textAnchor="middle"
                                                    >
                                                        {d.label}
                                                    </SvgText>
                                                ))}
                                            </Svg>
                                        </View>
                                    );
                                })()}
                            </View>
                        ) : <Text style={styles.noData}>No data available</Text>}
                    </View>
                )}

                {/* 3. Efficiency Score (Gamification) */}
                {(!view || view === 'Daily') && data.efficiency && (
                    <View style={[styles.card, { borderLeftColor: data.efficiency.color }]}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                            <Text style={styles.cardTitle}>⚡ Efficiency Score</Text>
                            <View style={{ backgroundColor: data.efficiency.color, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 }}>
                                <Text style={{ color: '#fff', fontWeight: 'bold' }}>{data.efficiency.grade}</Text>
                            </View>
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                            <View>
                                <Text style={{ fontSize: 36, fontWeight: 'bold', color: data.efficiency.color }}>
                                    {data.efficiency.score}%
                                </Text>
                                <Text style={{ color: colors.textMuted, fontSize: 12 }}>Schedule Adherence</Text>
                            </View>

                            {/* Simple Progress Bar Visual */}
                            <View style={{ flex: 1, marginLeft: 20 }}>
                                <View style={{ height: 12, backgroundColor: '#F3F4F6', borderRadius: 6, overflow: 'hidden' }}>
                                    <View style={{ height: '100%', width: `${data.efficiency.score}%`, backgroundColor: data.efficiency.color }} />
                                </View>
                                <Text style={{ alignSelf: 'flex-end', fontSize: 10, color: colors.textMuted, marginTop: 4 }}>
                                    Avg Delay: {data.efficiency.avgDelay}m
                                </Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* 4. Peak Hours (Traffic Wave) */}
                {(!view || view === 'Peak') && (
                    <View style={[styles.card, { borderLeftColor: '#06B6D4' }]}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
                            <Text style={styles.cardTitle}>🌊 Traffic Wave</Text>
                            <View style={{ backgroundColor: '#CFFAFE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
                                <Text style={{ fontSize: 10, fontWeight: 'bold', color: '#0891B2' }}>PEAK FLOW</Text>
                            </View>
                        </View>

                        <View style={{ alignItems: 'center', justifyContent: 'center', height: 180 }}>
                            <Svg height="180" width={screenWidth - 80} style={{ overflow: 'visible' }}>
                                <Defs>
                                    <LinearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                                        <Stop offset="0" stopColor="#06B6D4" stopOpacity="0.8" />
                                        <Stop offset="1" stopColor="#06B6D4" stopOpacity="0.1" />
                                    </LinearGradient>
                                </Defs>

                                {(() => {
                                    // Data Processing: 8 AM to 8 PM
                                    const startHour = 8;
                                    const endHour = 20;
                                    const totalHours = endHour - startHour + 1;

                                    // Generate points
                                    const points = [];
                                    let maxVal = 0;

                                    for (let i = 0; i < totalHours; i++) {
                                        const h = startHour + i;
                                        const rec = data.peak.find(p => p.Hour === h);
                                        const val = rec ? rec.Count : 0;
                                        if (val > maxVal) maxVal = val;
                                        points.push({ val, label: `${h}` });
                                    }

                                    // Dimensions
                                    const H = 150;
                                    const W = screenWidth - 80;
                                    const step = W / (points.length - 1);

                                    // Find Peak for Label
                                    const peakIndex = points.findIndex(p => p.val === maxVal);
                                    const peakX = peakIndex * step;
                                    const peakY = H - ((points[peakIndex].val / Math.max(maxVal, 1)) * H);

                                    // Bezier Path Gen
                                    const makePath = (isArea = false) => {
                                        const coords = points.map((p, i) => ({
                                            x: i * step,
                                            y: H - ((p.val / Math.max(maxVal, 1)) * H)
                                        }));

                                        let d = `M ${coords[0].x} ${coords[0].y}`;

                                        for (let i = 0; i < coords.length - 1; i++) {
                                            const p0 = coords[i === 0 ? 0 : i - 1];
                                            const p1 = coords[i];
                                            const p2 = coords[i + 1];
                                            const p3 = coords[i + 2] || p2;

                                            const cp1x = p1.x + (p2.x - p0.x) / 6;
                                            const cp1y = p1.y + (p2.y - p0.y) / 6;
                                            const cp2x = p2.x - (p3.x - p1.x) / 6;
                                            const cp2y = p2.y - (p3.y - p1.y) / 6;

                                            d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
                                        }

                                        if (isArea) {
                                            d += ` L ${W} ${H} L 0 ${H} Z`;
                                        }
                                        return d;
                                    };

                                    return (
                                        <>
                                            {/* Grid Lines */}
                                            <Rect x="0" y={H} width={W} height="1" fill="#E5E7EB" />

                                            {/* Area Fill */}
                                            <Path d={makePath(true)} fill="url(#grad)" />

                                            {/* Stroke Line */}
                                            <Path d={makePath(false)} fill="none" stroke="#06B6D4" strokeWidth="3" />

                                            {/* Peak Dot */}
                                            {maxVal > 0 && (
                                                <Circle cx={peakX} cy={peakY} r="6" fill="#fff" stroke="#06B6D4" strokeWidth="3" />
                                            )}

                                            {/* Labels (Every 3 hours) */}
                                            {points.map((p, i) => {
                                                if (i % 3 === 0 || i === points.length - 1) {
                                                    return (
                                                        <SvgText key={i} x={i * step} y={H + 20} fontSize="10" fill={colors.textMuted} textAnchor="middle">
                                                            {p.label}:00
                                                        </SvgText>
                                                    );
                                                }
                                                return null;
                                            })}
                                        </>
                                    );
                                })()}
                            </Svg>
                        </View>
                        {/* Peak Info Text */}
                        {(() => {
                            const maxP = data.peak.reduce((a, b) => a.Count > b.Count ? a : b, { Count: 0, Hour: 0 });
                            if (maxP.Count > 0) {
                                return (
                                    <View style={{ alignItems: 'center', marginTop: 10 }}>
                                        <Text style={{ color: '#06B6D4', fontWeight: 'bold' }}>
                                            Max Rush: {maxP.Hour}:00 ({maxP.Count} Patients)
                                        </Text>
                                    </View>
                                )
                            }
                            return <Text style={styles.noData}>No traffic data yet</Text>;
                        })()}
                    </View>
                )}

                {/* 4. Wait Times (Pulse Gauge) */}
                {(!view || view === 'Wait') && (
                    <View style={[styles.card, { borderLeftColor: '#EF4444' }]}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
                            <Text style={styles.cardTitle}>⏱️ Pulse Gauge</Text>
                            <Text style={{ fontSize: 12, color: colors.textMuted }}>Avg Wait Time</Text>
                        </View>

                        <View style={{ alignItems: 'center', justifyContent: 'center', height: 160 }}>
                            <Svg height="160" width="220" viewBox="0 0 200 120">
                                {(() => {
                                    // Config
                                    const cx = 100;
                                    const cy = 100;
                                    const r = 80;
                                    const width = 15;

                                    // Zones (Degrees: 180 total. 0 is left, 180 is right)
                                    // Green: 0-60 deg (0-15m)
                                    // Orange: 60-120 deg (15-30m)
                                    // Red: 120-180 deg (30m+)

                                    const describeArc = (x, y, radius, startAngle, endAngle) => {
                                        const start = {
                                            x: x + radius * Math.cos(Math.PI * (startAngle - 180) / 180),
                                            y: y + radius * Math.sin(Math.PI * (startAngle - 180) / 180)
                                        };
                                        const end = {
                                            x: x + radius * Math.cos(Math.PI * (endAngle - 180) / 180),
                                            y: y + radius * Math.sin(Math.PI * (endAngle - 180) / 180)
                                        };
                                        return [
                                            "M", start.x, start.y,
                                            "A", radius, radius, 0, 0, 1, end.x, end.y
                                        ].join(" ");
                                    };

                                    // Needle Logic
                                    // Map val (0-60m) to (0-180deg)
                                    // If neg (early), clamp to 0.
                                    let val = data.wait.avg || 0;
                                    if (val < 0) val = 0; // Early is 0 wait
                                    let deg = (val / 60) * 180;
                                    if (deg > 180) deg = 180;

                                    const needleAngle = deg;
                                    const needleRad = (needleAngle - 180) * (Math.PI / 180);
                                    const nx = cx + (r - 10) * Math.cos(needleRad);
                                    const ny = cy + (r - 10) * Math.sin(needleRad);

                                    return (
                                        <>
                                            {/* ZONES */}
                                            {/* Green (0-60 deg) */}
                                            <Path d={describeArc(cx, cy, r, 0, 60)} stroke="#10B981" strokeWidth={width} fill="none" strokeLinecap="round" />
                                            <Path d={describeArc(cx, cy, r, 0, 60)} stroke="#10B981" strokeWidth={width} strokeOpacity="0.2" fill="none" />

                                            {/* Orange (60-120 deg) */}
                                            <Path d={describeArc(cx, cy, r, 60, 120)} stroke="#F59E0B" strokeWidth={width} fill="none" strokeLinecap="round" />

                                            {/* Red (120-180 deg) */}
                                            <Path d={describeArc(cx, cy, r, 120, 180)} stroke="#EF4444" strokeWidth={width} fill="none" strokeLinecap="round" />

                                            {/* Labels */}
                                            <SvgText x="30" y="115" fontSize="10" fill={colors.textMuted}>0m</SvgText>
                                            <SvgText x="100" y="30" fontSize="10" fill={colors.textMuted} textAnchor="middle">30m</SvgText>
                                            <SvgText x="170" y="115" fontSize="10" fill={colors.textMuted}>60m+</SvgText>

                                            {/* Needle */}
                                            <Circle cx={cx} cy={cy} r="6" fill={colors.textMain} />
                                            <Path d={`M ${cx} ${cy} L ${nx} ${ny}`} stroke={colors.textMain} strokeWidth="3" strokeLinecap="round" />

                                            {/* Value Text */}
                                            <SvgText x={cx} y={cy - 25} fontSize="24" fontWeight="bold" fill={colors.textMain} textAnchor="middle">
                                                {val}m
                                            </SvgText>
                                            <SvgText x={cx} y={cy - 10} fontSize="10" fill={colors.textMuted} textAnchor="middle">
                                                Status: {val < 15 ? "Smooth" : val < 30 ? "Busy" : "Heavy"}
                                            </SvgText>
                                        </>
                                    );
                                })()}
                            </Svg>
                        </View>

                        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: -10 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' }} />
                                <Text style={{ fontSize: 10, color: colors.textMuted }}>Fast</Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#F59E0B' }} />
                                <Text style={{ fontSize: 10, color: colors.textMuted }}>Normal</Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' }} />
                                <Text style={{ fontSize: 10, color: colors.textMuted }}>Slow</Text>
                            </View>
                        </View>
                    </View>
                )}

            </ScrollView>
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    container: { padding: 20, paddingBottom: 50 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    card: {
        backgroundColor: colors.cardBackground,
        padding: 20,
        borderRadius: 16,
        marginBottom: 20,
        borderLeftWidth: 5,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    cardTitle: { fontSize: 18, fontWeight: '700', color: colors.textMain, marginBottom: 15 },
    dailyStatsRow: { flexDirection: 'row', justifyContent: 'space-between' },
    dailyStatItem: { alignItems: 'center' },
    dailyStatValue: { fontSize: 22, fontWeight: 'bold', color: colors.textMain },
    dailyStatLabel: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
    noData: { color: colors.textMuted, fontStyle: 'italic', alignSelf: 'center', marginTop: 20 },
    waitRow: { flexDirection: 'row', gap: 20 },
    waitBox: {
        flex: 1,
        backgroundColor: '#F0FDFA',
        padding: 15,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E5E7EB'
    },
    waitValue: { fontSize: 24, fontWeight: 'bold', color: colors.primary },
    waitLabel: { fontSize: 14, color: colors.textMuted, marginTop: 4 },
    waitHint: { fontSize: 11, color: colors.textMuted, marginTop: 15, fontStyle: 'italic' },
    retryBtn: { marginTop: 15, backgroundColor: colors.buttonPrimary, padding: 10, borderRadius: 8 }
});

export default ReportsScreen;
