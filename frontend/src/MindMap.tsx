import { useState } from "react";
import { Link as RLink } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import ReactFlow, { Background, Controls, Edge, Node } from "reactflow";
import "reactflow/dist/style.css";
import { api } from "./api";
import { gradBtn } from "./theme";
import { Spinner } from "./ui";
import { Title, Wrap } from "./pages";

export default function MindMap() {
  const { data } = useQuery({ queryKey: ["pathways"], queryFn: () => api("/pathways") }); const [sid, setSid] = useState("pcm"); const [sel, setSel] = useState<any>(null);
  if (!data) return <Spinner />;
  const s = data.find((x: any) => x.id === sid) || data[0]; const careers: any[] = []; s.degrees.forEach((d: any) => d.careers.forEach((c: any) => { if (!careers.some((x) => x.id === c.id)) careers.push(c); }));
  const st = (bg: string): any => ({ background: bg, color: "#fff", border: "1px solid rgba(255,255,255,.25)", borderRadius: 12, width: 190, fontSize: 13, padding: 8 });
  const mid = Math.max(s.degrees.length * 100, careers.length * 62) / 2;
  const nodes: Node[] = [{ id: "me", position: { x: 0, y: mid }, data: { label: "Student" }, style: { ...st("#7C3AED"), width: 110 } },
    { id: "st", position: { x: 170, y: mid }, data: { label: s.name }, style: st(s.color + "CC") },
    ...s.degrees.map((d: any, i: number) => ({ id: `d${i}`, position: { x: 420, y: i * 100 + 10 }, data: { label: `${d.name} (${d.duration})` }, style: st("#312070") })),
    ...careers.map((c, j) => ({ id: `c${c.id}`, position: { x: 700, y: j * 62 }, data: { label: c.name, c }, style: st("#1F3A5F") }))];
  const edges: Edge[] = [{ id: "e0", source: "me", target: "st", animated: true }, ...s.degrees.map((_: any, i: number) => ({ id: `es${i}`, source: "st", target: `d${i}`, animated: true })),
    ...s.degrees.flatMap((d: any, i: number) => d.careers.map((c: any) => ({ id: `ed${i}-${c.id}`, source: `d${i}`, target: `c${c.id}` })))].map((e: any) => ({ ...e, style: { stroke: s.color, strokeWidth: 1.5 } }));
  return (<Wrap>
    <Title a="Career" b="mind map" sub="Student → stream → degree → career. Click a career to see more." />
    <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 2 }}>{data.map((x: any) => <Chip key={x.id} label={x.name} clickable onClick={() => { setSid(x.id); setSel(null); }}
      sx={{ border: `2px solid ${x.color}`, bgcolor: x.id === sid ? x.color : "transparent", color: x.id === sid ? "#0B0720" : "text.primary" }} />)}</Stack>
    <Box className="glass" sx={{ height: 600, overflow: "hidden" }}><ReactFlow key={sid} nodes={nodes} edges={edges} fitView nodesDraggable={false} onNodeClick={(_, n: any) => setSel(n.data.c || null)}>
      <Background color="#6D4BD8" gap={26} /><Controls showInteractive={false} /></ReactFlow></Box>
    {sel && <Box className="glass page" sx={{ p: 3, mt: 2 }}><Typography variant="h6">{sel.name}</Typography>
      <Button component={RLink} to={`/careers/${sel.id}`} sx={{ ...gradBtn, mt: 1.5 }}>Open career details</Button></Box>}
  </Wrap>);
}

