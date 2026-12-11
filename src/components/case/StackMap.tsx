const GROUP: Record<string, string> = {
  'llama-3': 'Model', 'qlora / peft': 'Model', pytorch: 'Model', xgboost: 'Model', lstm: 'Model', sarimax: 'Model',
  'isolation forest': 'Model', autoencoder: 'Model', 'qwen2.5-1.5b (4-bit)': 'Model', unsloth: 'Model', 'trl (grpo)': 'Model',
  'gemini (optional)': 'Model', 'databricks-hosted llms': 'Model', 'snowflake cortex ai': 'Model', 'text2sql': 'Model',
  'multi-agent': 'Model', 'quasi-experiments': 'Model',
  snowflake: 'Data', duckdb: 'Data', sql: 'Data', 'csv ledgers': 'Data', 'yaml configuration': 'Data', 'python stored procedures': 'Data', python: 'Data',
  'aws ec2': 'Serving', fastapi: 'Serving', 'cloud run': 'Serving', vercel: 'Serving', 'cloud relay': 'Serving', 'github actions': 'Serving', 'ci/cd': 'Serving', typescript: 'Serving', openenv: 'Serving',
  shap: 'Eval', 'model monitoring': 'Eval',
  streamlit: 'UI', gradio: 'UI', plotly: 'UI', tableau: 'UI', pwa: 'UI', 'lod calculations': 'UI',
};
const ORDER = ['Model', 'Data', 'Serving', 'Eval', 'UI'];

export default function StackMap({ stack, accent }: { stack: string[]; accent: string }) {
  const groups: Record<string, string[]> = {};
  const other: string[] = [];
  for (const s of stack) {
    const g = GROUP[s.toLowerCase()];
    if (g) (groups[g] ||= []).push(s);
    else other.push(s);
  }
  const grouped = other.length * 2 <= stack.length;
  if (!grouped) {
    return (
      <ul className="flex flex-wrap gap-2">
        {stack.map((s) => <li key={s} className="chip">{s}</li>)}
      </ul>
    );
  }
  const rows = [...ORDER.filter((g) => groups[g]).map((g) => [g, groups[g]] as const), ...(other.length ? [['Other', other] as const] : [])];
  return (
    <dl className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2">
      {rows.map(([g, items]) => (
        <div key={g} className="bg-ink p-5">
          <dt className="kicker" style={{ color: accent }}>{g}</dt>
          <dd className="mt-3">
            <ul className="flex flex-wrap gap-2">
              {items.map((s) => <li key={s} className="chip">{s}</li>)}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  );
}
