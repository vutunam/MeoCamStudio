# P5 ACTION ENGINE DESIGN — ACTION SEQUENCE & PHYSICAL INTERACTION ENGINE (MEOCAM STUDIO)

## 1. Kiến trúc tổng thể
`window.ActionEngine` (`v5.0.0`) là hệ thống điều phối hành động và tương tác kinematic có kiểm soát, viết hoàn toàn bằng **Vanilla JavaScript**, tái sử dụng toàn bộ nền tảng WebGL2 hiện có (`Nguoi3D`, `VeVat`, `Phong`, `StageEngine`, `CharacterFactory`, `AnimalFactory`, `ProceduralAssetFactory`, `ANIM_LAYERS`, `kiemTraTamVoi()`, `taoQuanLyVat()`, `timDuongDi()`).

Luồng xử lý:
```
Episode JSON V2 / Canonical Episode IR
  → ActionRegistry (Semantic Templates & Phases)
  → ActionCompiler & Scheduler (Absolute Timing, Dependencies, Interrupts, Conflict Check)
  → ActionEvaluator (Pure Deterministic Evaluation at absoluteTime)
  → InteractionSolver (2-Bone IK + Anchor Resolution + Handover Sync)
  → Ownership & Object State Manager (taoQuanLyVat Single-Owner State Machine)
  → StageEngine.renderStageFrame() + ActionEngine.renderDynamicProps() (Shared S.P.tN Depth)
```

## 2. Cấu trúc Module (`anime/actions/`)
| File | Trách nhiệm |
|---|---|
| [action_registry.js](file:///d:/meo-cam-anime/anime/actions/action_registry.js) | `ActionRegistry` + 60+ semantic action templates (Movement, Hand, Body, Social, Food Prep, Drink Prep, Animal, Environment) và phase profiles (`pick_up`, `put_down`, `handover`, `pour_drink`, `sit_down`). |
| [ik_solver.js](file:///d:/meo-cam-anime/anime/actions/ik_solver.js) | `solveHandIK()` (tận dụng `kiemTraTamVoi()` của `Nguoi3D`), `resolveAnchorWorldPos()`, `solveHandoverPoint()` (đồng bộ 2 tay giver/receiver + phát hiện va chạm < 0.42m + clamp an toàn khi `UNREACHABLE_TARGET`). |
| [action_compiler.js](file:///d:/meo-cam-anime/anime/actions/action_compiler.js) | `compileActions()` biên dịch Canonical IR hoặc Episode JSON V2 sang `CompiledActionPlan`: chuẩn hóa thời gian tuyệt đối, giải `interrupts`, kiểm tra `depends_on`, phát hiện `HAND_CONFLICT` / `CHANNEL_CONFLICT` (cho phép 2 tay `left` & `right` chạy song song). |
| [action_evaluator.js](file:///d:/meo-cam-anime/anime/actions/action_evaluator.js) | `evaluateActionsAt(plan, absoluteTime)` thuần túy deterministic (chunk-safe): replay transitions qua `taoQuanLyVat()`, tính world transform cho mọi actor, dynamic prop (`world`/`held`/`placed`/`transferred`), animal (`navigation` + `sniff` + `gaze` + `tail_wag`), và `getSceneContinuitySnapshot()`. |
| [index.js](file:///d:/meo-cam-anime/anime/actions/index.js) | Public API `window.ActionEngine` + `renderDynamicProps()` render đạo cụ di động qua `VeVat` với `S.P.tN` occlusion. |

## 3. Public API (`window.ActionEngine`)
- `compileActions(canonicalIROrEpisode, opts)` → `CompiledActionPlan`
- `evaluateActionsAt(plan, absoluteTime, context)` → `{ absolute_time, scene, actors, animals, objects, ownershipIntegrity, diagnostics, metrics }`
- `resolveInteraction(action, context)` → kết quả `solveHandIK()`
- `getActorStateAt(plan, actorId, absoluteTime)`
- `getObjectStateAt(plan, objectId, absoluteTime)`
- `getOwnershipAt(plan, objectId, absoluteTime)`
- `getSceneContinuitySnapshot(plan, sceneIndex)`
- `getInteractionDiagnostics(planOrFrame)`
- `renderDynamicProps(evaluatedFrame, sceneObj, g, cam, B, opts)`

## 4. Determinism, Multi-Actor & Continuity
- **Chunk-safe:** Mọi trạng thái tại giây `t` được tính trực tiếp từ `CompiledActionPlan` tại `t`, không phụ thuộc frame `t - dt`.
- **Single-owner invariant:** Mọi thao tác `pick_up`, `put_down`, `handover` đều đi qua `taoQuanLyVat()`. Chuyển quyền sở hữu chỉ commit tại `tContact`; nếu bị `interrupt` trước `tContact`, quyền sở hữu hoàn trả an toàn về `giver`.
- **Multi-scene Continuity:** Trạng thái `prop_variant` (`whole → sliced → stuffed → wrapped`), `fill_level`, `owner`, vị trí đứng/ngồi của nhân vật và động vật được giữ liên tục xuyên qua ranh giới chuyển scene `[abs_start, abs_end)`.
