import type { Field, Item } from '../core/types'

export const fields: Field[] = [
  {"key": "weight", "label": "基料湿重／补料库存", "type": "number", "unit": "kg", "min": 0, "max": 1000, "step": 0.01},
  {"key": "water", "label": "湿基含水率", "type": "number", "unit": "%", "min": 0, "max": 100, "step": 0.1},
  {"key": "carbon", "label": "干基碳含量", "type": "number", "unit": "%", "min": 0, "max": 100, "step": 0.1},
  {"key": "nitrogen", "label": "干基氮含量", "type": "number", "unit": "%", "min": 0, "max": 100, "step": 0.1},
  {"key": "role", "label": "试配角色", "type": "select", "options": ["固定层", "碳料候选", "氮料候选"]},
  {"key": "batch", "label": "子批号", "type": "text"},
  {"key": "origin", "label": "原批次", "type": "text", "optional": true},
]

export const seedRecords: Item[] = [
  {"id": "CP01", "name": "叶菜修剪屑", "group": "固定湿层", "values": {"weight": 5, "water": 84, "carbon": 43, "nitrogen": 3.8, "role": "固定层", "batch": "SC-0901-1", "origin": "SC-0901"}, "note": "蔬圃清理后的植物叶片，原袋 SC-0901 拆分。"},
  {"id": "CP02", "name": "嫩茎碎段", "group": "固定湿层", "values": {"weight": 3, "water": 80, "carbon": 45, "nitrogen": 3.1, "role": "固定层", "batch": "SC-0901-2", "origin": "SC-0901"}, "note": "与叶菜屑同袋拆出，先沥去可见水滴后称。"},
  {"id": "CP03", "name": "少量成熟叶片", "group": "固定过渡层", "values": {"weight": 2, "water": 64, "carbon": 46, "nitrogen": 2.5, "role": "固定层", "batch": "SC-0901-2a", "origin": "SC-0901-2"}, "note": "午前修枝时从 SC-0901-2 再分装，单独密封。"},
  {"id": "CP04", "name": "干叶屑", "group": "固定干层", "values": {"weight": 1.5, "water": 20, "carbon": 48, "nitrogen": 1.0, "role": "固定层", "batch": "GY-0902", "origin": ""}, "note": "与碎纸屑分袋，单独计重。"},
  {"id": "CP05", "name": "碎纸屑", "group": "备料仓", "values": {"weight": 10, "water": 10, "carbon": 46, "nitrogen": 0.25, "role": "碳料候选", "batch": "ZL-0903", "origin": ""}, "note": "库存量视为本轮允许加料上限。"},
  {"id": "CP06", "name": "嫩草屑", "group": "备料仓", "values": {"weight": 8, "water": 78, "carbon": 45, "nitrogen": 4.5, "role": "氮料候选", "batch": "NC-0904-1", "origin": "NC-0904"}, "note": "备选氮料，可在方案内不使用。"},
]
