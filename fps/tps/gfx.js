// 畫面品質：色調映射、環境反射、即時陰影、後製（環境遮蔽、泛光、抗鋸齒），依畫質等級開關。
//  高：陰影 2048＋GTAO 環境遮蔽＋泛光＋MSAA
//  中：陰影 1024＋泛光（半解析度），沒有環境遮蔽
//  低：沒有陰影、沒有後製，材質維持卡通（shim.js）
import { EffectComposer } from './vendor/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from './vendor/postprocessing/GTAOPass.js';
import { OutputPass } from './vendor/postprocessing/OutputPass.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';
import { gfxLevel } from './gfx-level.js';

const T = window.THREE;

export function createGfx(renderer, scene, camera) {
  const level = gfxLevel(), hi = level === 'high', lo = level === 'low';
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = lo ? T.NoToneMapping : T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = !lo;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  // 環境反射：程式產生的室內攝影棚環境（不用下載 HDR），給 PBR 材質真實的反光
  if (!lo) {
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
    scene.environmentIntensity = .55;
    pm.dispose();
  }

  // 燈光：天光＋窗外斜射的夕陽（投影）＋補光
  const hemi = new T.HemisphereLight(0xf4f8ff, 0x6b5a48, lo ? 1.6 : .55);
  const sun = new T.DirectionalLight(0xffe2b8, lo ? 1.9 : 3.1);
  sun.position.set(-14, 22, -12);
  const fill = new T.DirectionalLight(0xbfd8ff, lo ? .5 : .45); fill.position.set(12, 10, -14);
  scene.add(hemi, sun, sun.target, fill);
  if (lo) scene.add(new T.AmbientLight(0xffffff, .5));
  if (!lo) {
    const S = hi ? 2048 : 1024, R = hi ? 22 : 17;
    sun.castShadow = true;
    sun.shadow.mapSize.set(S, S);
    Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 70 });
    sun.shadow.bias = -.0004; sun.shadow.normalBias = .025; sun.shadow.radius = 3;
  }
  // 槍口火光／爆炸閃光（固定兩盞，避免燈數變化讓材質重新編譯）
  const flash = new T.PointLight(0xffc070, 0, 7, 2), boom = new T.PointLight(0xff9a50, 0, 12, 2);
  scene.add(flash, boom);

  // 後製
  let composer = null, bloom = null, ao = null;
  if (!lo) {
    const rt = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: hi ? 4 : 0 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    if (hi) {
      ao = new GTAOPass(scene, camera, 1, 1);
      ao.updateGtaoMaterial({ radius: .55, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 12 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      ao.blendIntensity = .85;
      composer.addPass(ao);
    }
    bloom = new UnrealBloomPass(new T.Vector2(1, 1), hi ? .6 : .5, .45, 2.2);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  const tmp = new T.Vector3();
  return {
    level, sun, hemi, flash, boom,
    /** 陰影跟著玩家走（只算周圍 17 公尺，畫面更清楚）；以陰影貼圖的像素對齊避免閃爍 */
    follow(x, z) {
      if (lo) return;
      const step = sun.shadow.camera.right * 2 / sun.shadow.mapSize.x;
      tmp.set(Math.round(x / step) * step, 0, Math.round(z / step) * step);
      sun.target.position.copy(tmp); sun.position.set(tmp.x - 14, 22, tmp.z - 12);
    },
    /** 每格衰減閃光 */
    tick(dt) { flash.intensity = Math.max(0, flash.intensity - dt * 90); boom.intensity = Math.max(0, boom.intensity - dt * 140); },
    muzzle(x, y, z, color, k = 1) { if (lo) return; flash.position.set(x, y, z); flash.color.set(color).lerp(new T.Color(0xffc070), .5 / k); flash.intensity = 6 * k; flash.distance = 6 + 3 * k; },
    blast(x, z, color = 0xff9a50, k = 1) { if (lo) return; boom.position.set(x, 1.2, z); boom.color.set(color); boom.intensity = Math.max(boom.intensity, 28 * k); },
    resize(w, h, pr) {
      if (!composer) return;
      composer.setPixelRatio(pr); composer.setSize(w, h);
      if (bloom && !hi) bloom.resolution.set(w / 2, h / 2);
    },
    /** 太慢時先關環境遮蔽 */
    degrade() { if (ao && ao.enabled) { ao.enabled = false; return true; } return false; },
    render() { if (composer) composer.render(); else renderer.render(scene, camera); },
    /** 場景底色與霧（寫實版用淡霧做空氣感） */
    setAtmosphere(color) {
      scene.background = new T.Color(color);
      scene.fog = lo ? new T.Fog(color, 30, 75) : new T.Fog(color, 38, 95);
    },
  };
}
