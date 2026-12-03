import { Box, Typography, useTheme } from "@mui/material";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function Chart({ title, obj }: { title: string; obj?: Record<string, number> }) {
  const t = useTheme(); const rows = Object.entries(obj || {}).map(([name, value]) => ({ name, value })); const tick = { fill: t.palette.text.secondary, fontSize: 11 };
  return (<Box className="glass" sx={{ p: 2.5, height: "100%", boxSizing: "border-box" }}><Typography variant="h6" sx={{ mb: 1 }}>{title}</Typography>
    {rows.length ? <ResponsiveContainer width="100%" height={240}><BarChart data={rows}>
      <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A78BFA" /><stop offset="1" stopColor="#7C3AED" /></linearGradient></defs>
      <CartesianGrid stroke={t.palette.divider} vertical={false} /><XAxis dataKey="name" tick={tick} interval={0} angle={-25} textAnchor="end" height={60} />
      <YAxis domain={[0, 100]} tick={tick} /><Tooltip contentStyle={{ background: t.palette.background.paper, color: t.palette.text.primary, border: `1px solid ${t.palette.divider}`, borderRadius: 10 }} cursor={{ fill: t.palette.divider }} />
      <Bar dataKey="value" fill="url(#bg)" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>
      : <Typography color="text.secondary">No data yet.</Typography>}</Box>);
}
