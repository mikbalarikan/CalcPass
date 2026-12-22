export type Angle = 'DEG' | 'RAD' | 'GRAD'
export type Mode = 'auto' | 'fix' | 'sci' | 'eng'
export type Variables = Record<string, string>
export type Options = { angle: Angle; ans: string; memory: string; mode: Mode; digits: number; variables?: Variables }
export type Result = { display: string; raw: string; fraction?: string; real?: number; formula?: import('./notation').FormulaNode }
export type PanelProps = { angle: Angle; onUse: (expression: string) => void; onAngle: (angle: Angle) => void }
export type LabView = 'graph' | 'iteration' | 'solve'
export type LabProps = PanelProps & { initial: LabView; expression?: string }
export type ToolId = 'units' | 'equations' | 'stats' | 'matrix' | 'vector' | 'base'
export type ToolsProps = PanelProps & { initial: ToolId }
