"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const tooltipStyle = {
  backgroundColor: "rgba(8, 17, 34, 0.94)",
  border: "1px solid rgba(147, 197, 253, 0.22)",
  borderRadius: 10,
  fontSize: 12,
  fontFamily: "var(--font-sans)",
  color: "#f1f5f9",
  boxShadow: "0 12px 30px rgba(2, 6, 23, 0.65)",
};

export function TierDistributionChart({ data }: { data: { name: string; value: number; fill: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height={210}>
      <BarChart data={data} margin={{ top: 20, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid stroke="rgba(147, 197, 253, 0.08)" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fill: "#94a3b8", fontSize: 11.5, fontFamily: "var(--font-sans)" }}
          axisLine={{ stroke: "rgba(147, 197, 253, 0.16)" }}
          tickLine={false}
          dy={6}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fill: "#64748b", fontSize: 11, fontFamily: "var(--font-mono)" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          itemStyle={{ color: "#f1f5f9", fontFamily: "var(--font-mono)" }}
          cursor={{ fill: "rgba(147, 197, 253, 0.06)" }}
        />
        <Bar dataKey="value" barSize={34} radius={[4, 4, 0, 0]} name="Vendors">
          {data.map((d, i) => (
            <Cell key={i} fill={d.fill} />
          ))}
          <LabelList
            dataKey="value"
            position="top"
            style={{ fill: "#cbd5e1", fontSize: 11, fontWeight: 600, fontFamily: "var(--font-mono)" }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function EvidenceDonut({ data }: { data: { name: string; value: number; fill: string }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="relative h-[200px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip
            contentStyle={tooltipStyle}
            itemStyle={{ color: "#f1f5f9", fontFamily: "var(--font-mono)" }}
          />
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={58}
            outerRadius={82}
            startAngle={90}
            endAngle={-270}
            paddingAngle={1}
            stroke="rgba(4, 9, 20, 0.9)"
            strokeWidth={2}
          >
            {data.map((d, i) => (
              <Cell key={i} fill={d.fill} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-2xl font-semibold tabular-nums text-slate-100">{total}</span>
        <span className="mt-0.5 text-[11.5px] font-medium uppercase tracking-wider text-slate-400">total items</span>
      </div>
    </div>
  );
}
