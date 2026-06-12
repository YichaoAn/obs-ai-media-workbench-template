import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TEMPLATE_NAME = "AI自媒体录制工作台";
const CANVAS = { width: 1920, height: 1080 };
const SIDE_PANEL = 96;
const CONTENT = {
  x: SIDE_PANEL,
  y: 0,
  width: CANVAS.width - SIDE_PANEL * 2,
  height: CANVAS.height
};
const AVATAR = { size: 220, margin: 56 };

const root = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(root, "assets");

function obsDir() {
  if (process.platform === "darwin") {
    return path.join(os.homedir(), "Library", "Application Support", "obs-studio");
  }
  if (process.platform === "win32") {
    return path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "obs-studio");
  }
  return path.join(os.homedir(), ".config", "obs-studio");
}

function uuid() {
  return crypto.randomUUID();
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

function backupIfExists(filePath) {
  if (!fs.existsSync(filePath)) return;
  const backupPath = `${filePath}.bak-${timestamp()}`;
  fs.copyFileSync(filePath, backupPath);
  console.log(`Backup created: ${backupPath}`);
}

function copyFile(name, targetDir) {
  const target = path.join(targetDir, name);
  backupIfExists(target);
  fs.copyFileSync(path.join(assetsDir, name), target);
}

function hotkey(key) {
  return [{ control: true, alt: true, command: true, key: `OBS_KEY_${key}` }];
}

function baseSource({ name, id, settings = {}, filters = [] }) {
  return {
    prev_ver: 536936450,
    name,
    uuid: uuid(),
    id,
    versioned_id: id,
    settings,
    mixers: 0,
    sync: 0,
    flags: 0,
    volume: 1,
    balance: 0.5,
    enabled: true,
    muted: false,
    "push-to-mute": false,
    "push-to-mute-delay": 0,
    "push-to-talk": false,
    "push-to-talk-delay": 0,
    hotkeys: {},
    deinterlace_mode: 0,
    deinterlace_field_order: 0,
    monitoring_type: 0,
    private_settings: {},
    ...(filters.length ? { filters } : {})
  };
}

function filterSource({ name, id, versionedId = id, settings = {} }) {
  return {
    prev_ver: 536936450,
    name,
    uuid: uuid(),
    id,
    versioned_id: versionedId,
    settings,
    mixers: 0,
    sync: 0,
    flags: 0,
    volume: 1,
    balance: 0.5,
    enabled: true,
    muted: false,
    "push-to-mute": false,
    "push-to-mute-delay": 0,
    "push-to-talk": false,
    "push-to-talk-delay": 0,
    hotkeys: {},
    deinterlace_mode: 0,
    deinterlace_field_order: 0,
    monitoring_type: 0,
    private_settings: {}
  };
}

function baseItem(name, sourceUuid, id, pos, bounds) {
  return {
    name,
    source_uuid: sourceUuid,
    visible: true,
    locked: false,
    rot: 0,
    align: 5,
    bounds_type: 2,
    bounds_align: 0,
    bounds_crop: false,
    crop_left: 0,
    crop_top: 0,
    crop_right: 0,
    crop_bottom: 0,
    id,
    group_item_backup: false,
    pos,
    scale: { x: 1, y: 1 },
    bounds,
    scale_filter: "bicubic",
    blend_method: "default",
    blend_type: "normal",
    show_transition: { duration: 0 },
    hide_transition: { duration: 0 },
    private_settings: {}
  };
}

function sceneSource(name, key, items) {
  const source = baseSource({
    name,
    id: "scene",
    settings: { custom_size: false, id_counter: items.length, items }
  });
  source.hotkeys = { "OBSBasic.SelectScene": hotkey(key) };
  for (const item of items) {
    source.hotkeys[`libobs.show_scene_item.${item.id}`] = [];
    source.hotkeys[`libobs.hide_scene_item.${item.id}`] = [];
  }
  return source;
}

function updateIniValue(text, section, key, value) {
  const lines = text ? text.split(/\r?\n/) : [];
  let inSection = false;
  let sectionFound = false;
  let keySet = false;

  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(/^\[(.+)]$/);
    if (match) {
      if (inSection && !keySet) {
        lines.splice(index, 0, `${key}=${value}`);
        keySet = true;
        index += 1;
      }
      inSection = match[1] === section;
      sectionFound ||= inSection;
      continue;
    }
    if (inSection && lines[index].startsWith(`${key}=`)) {
      lines[index] = `${key}=${value}`;
      keySet = true;
    }
  }

  if (!sectionFound) {
    if (lines.length && lines.at(-1) !== "") lines.push("");
    lines.push(`[${section}]`, `${key}=${value}`);
  } else if (inSection && !keySet) {
    lines.push(`${key}=${value}`);
  }

  return `${lines.join("\n").replace(/\n+$/g, "")}\n`;
}

function buildSceneCollection(assetTargetDir) {
  const background = baseSource({
    name: "背景底色",
    id: "color_source",
    settings: { color: 4278982178, width: CANVAS.width, height: CANVAS.height }
  });

  const camera = baseSource({
    name: "摄像头小窗",
    id: process.platform === "darwin" ? "av_capture_input_v2" : "dshow_input",
    settings: {}
  });

  const screen = baseSource({
    name: "主屏幕捕获",
    id: process.platform === "darwin" ? "screen_capture" : "monitor_capture",
    settings: {
      application: "",
      display_uuid: "",
      type: 0,
      window: 0,
      show_cursor: true,
      hide_obs: true,
      show_empty_names: false,
      show_hidden_windows: true
    }
  });

  const sideSticker = baseSource({
    name: "横版侧边贴纸",
    id: "browser_source",
    settings: {
      is_local_file: true,
      local_file: path.join(assetTargetDir, "side-stickers.html"),
      url: "",
      width: CANVAS.width,
      height: CANVAS.height,
      shutdown: false,
      restart_when_active: true,
      webpage_control_level: 0,
      css: "",
      reroute_audio: false
    }
  });

  const roundAvatar = baseSource({
    name: "摄像头小窗 圆形头像",
    id: "group",
    settings: {
      custom_size: true,
      cx: 1024,
      cy: 1024,
      id_counter: 1,
      items: [
        {
          ...baseItem("摄像头小窗", camera.uuid, 1, { x: 0, y: 0 }, { x: 1024, y: 1024 }),
          locked: true,
          bounds_type: 3,
          bounds_crop: true
        }
      ]
    },
    filters: [
      filterSource({
        name: "圆形头像遮罩",
        id: "mask_filter",
        versionedId: "mask_filter_v2",
        settings: {
          type: "mask_alpha_filter.effect",
          image_path: path.join(assetTargetDir, "circle-mask.png"),
          color: 16777215,
          opacity: 1,
          stretch: true
        }
      })
    ]
  });

  const canvasBounds = { x: CANVAS.width, y: CANVAS.height };
  const contentBounds = { x: CONTENT.width, y: CONTENT.height };
  const contentPos = { x: CONTENT.x, y: CONTENT.y };
  const avatarPos = {
    x: CONTENT.x + CONTENT.width - AVATAR.size - AVATAR.margin,
    y: CONTENT.y + CONTENT.height - AVATAR.size - AVATAR.margin
  };

  const talking = sceneSource("00 露脸讲解 - 人像大屏", "A", [
    { ...baseItem("背景底色", background.uuid, 1, { x: 0, y: 0 }, canvasBounds), locked: true, bounds_type: 1 },
    { ...baseItem("横版侧边贴纸", sideSticker.uuid, 2, { x: 0, y: 0 }, { x: 0, y: 0 }), locked: true, bounds_type: 0 },
    { ...baseItem("摄像头小窗", camera.uuid, 3, contentPos, contentBounds), bounds_type: 3, bounds_crop: true }
  ]);

  const demo = sceneSource("01 操作演示 - 人像右下角", "S", [
    { ...baseItem("背景底色", background.uuid, 1, { x: 0, y: 0 }, canvasBounds), locked: true, bounds_type: 1 },
    { ...baseItem("横版侧边贴纸", sideSticker.uuid, 2, { x: 0, y: 0 }, { x: 0, y: 0 }), locked: true, bounds_type: 0 },
    baseItem("主屏幕捕获", screen.uuid, 3, contentPos, contentBounds),
    baseItem("摄像头小窗 圆形头像", roundAvatar.uuid, 4, avatarPos, { x: AVATAR.size, y: AVATAR.size })
  ]);

  const clean = sceneSource("02 只录屏 - 无头像", "D", [
    { ...baseItem("背景底色", background.uuid, 1, { x: 0, y: 0 }, canvasBounds), locked: true, bounds_type: 1 },
    { ...baseItem("横版侧边贴纸", sideSticker.uuid, 2, { x: 0, y: 0 }, { x: 0, y: 0 }), locked: true, bounds_type: 0 },
    baseItem("主屏幕捕获", screen.uuid, 3, contentPos, contentBounds)
  ]);

  return {
    AuxAudioDevice1: { name: "麦克风/Aux", id: "coreaudio_input_capture", prev_ver: 536936450, settings: {} },
    current_scene: demo.name,
    current_program_scene: demo.name,
    current_transition: "移动转场",
    groups: [],
    modules: {
      "auto-scene-switcher": { active: false, interval: 300, non_matching_scene: "", switches: [] },
      output_timer: {
        autoStartRecordTimer: false,
        autoStartStreamTimer: false,
        pauseRecordTimer: true,
        recordTimerHours: 0,
        recordTimerMinutes: 0,
        recordTimerSeconds: 30,
        streamTimerHours: 0,
        streamTimerMinutes: 0,
        streamTimerSeconds: 30
      },
      scripts_tool: []
    },
    name: TEMPLATE_NAME,
    preview_locked: false,
    quick_transitions: [],
    resolution: { x: CANVAS.width, y: CANVAS.height },
    migration_resolution: { x: CANVAS.width, y: CANVAS.height },
    scene_order: [{ name: talking.name }, { name: demo.name }, { name: clean.name }],
    sources: [background, camera, sideSticker, talking, screen, roundAvatar, demo, clean],
    transition_duration: 650,
    transitions: []
  };
}

function buildProfile(recordingPath) {
  return `[General]
Name=${TEMPLATE_NAME}

[Video]
BaseCX=${CANVAS.width}
BaseCY=${CANVAS.height}
OutputCX=${CANVAS.width}
OutputCY=${CANVAS.height}
FPSType=0
FPSCommon=60
ScaleType=lanczos

[SimpleOutput]
FilePath=${recordingPath}
RecFilePath=${recordingPath}
RecFormat2=mp4
RecEncoder=apple_h264
RecQuality=HQ
ABitrate=192

[Output]
Mode=Simple

[AdvOut]
RecType=Standard
RecFilePath=${recordingPath}
RecFormat2=mp4
RecEncoder=com.apple.videotoolbox.videoencoder.ave.avc
RecRescaleRes=${CANVAS.width}x${CANVAS.height}
RecTracks=1
FFOutputToFile=true
FFRescaleRes=${CANVAS.width}x${CANVAS.height}
FFAudioMixes=1
`;
}

const targetObsDir = obsDir();
const assetTargetDir = path.join(targetObsDir, "ip-assets");
const sceneDir = path.join(targetObsDir, "basic", "scenes");
const profileDir = path.join(targetObsDir, "basic", "profiles", TEMPLATE_NAME);
const recordingPath = path.join(os.homedir(), "Movies", "OBS-AI-Media");

ensureDir(assetTargetDir);
ensureDir(sceneDir);
ensureDir(profileDir);
ensureDir(recordingPath);

copyFile("side-stickers.html", assetTargetDir);
copyFile("side-sticker-config.json", assetTargetDir);
copyFile("circle-mask.png", assetTargetDir);

const scenePath = path.join(sceneDir, `${TEMPLATE_NAME}.json`);
const profilePath = path.join(profileDir, "basic.ini");
backupIfExists(scenePath);
backupIfExists(profilePath);

fs.writeFileSync(
  scenePath,
  `${JSON.stringify(buildSceneCollection(assetTargetDir), null, 2)}\n`
);
fs.writeFileSync(profilePath, buildProfile(recordingPath));

const globalIniPath = path.join(targetObsDir, "global.ini");
backupIfExists(globalIniPath);
let globalIni = fs.existsSync(globalIniPath) ? fs.readFileSync(globalIniPath, "utf8") : "";
globalIni = updateIniValue(globalIni, "Basic", "Profile", TEMPLATE_NAME);
globalIni = updateIniValue(globalIni, "Basic", "ProfileDir", TEMPLATE_NAME);
globalIni = updateIniValue(globalIni, "Basic", "SceneCollection", TEMPLATE_NAME);
globalIni = updateIniValue(globalIni, "Basic", "SceneCollectionFile", TEMPLATE_NAME);
globalIni = updateIniValue(globalIni, "Hotkeys", "OBSBasic.StartRecording", JSON.stringify(hotkey("R")));
globalIni = updateIniValue(globalIni, "Hotkeys", "OBSBasic.StopRecording", JSON.stringify(hotkey("R")));
fs.writeFileSync(globalIniPath, globalIni);

const userIniPath = path.join(targetObsDir, "user.ini");
backupIfExists(userIniPath);
let userIni = fs.existsSync(userIniPath) ? fs.readFileSync(userIniPath, "utf8") : "";
userIni = updateIniValue(userIni, "General", "HotkeyFocusType", "NeverDisableHotkeys");
fs.writeFileSync(userIniPath, userIni);

console.log(`Installed OBS template: ${TEMPLATE_NAME}`);
console.log(`OBS config: ${targetObsDir}`);
console.log(`Recordings: ${recordingPath}`);
console.log("Open OBS, choose Normal Mode if prompted, then select your display and camera if needed.");
