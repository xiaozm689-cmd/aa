import Phaser from 'phaser'
import BootScene from './scenes/BootScene'
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './constant/CanvasSize'
import UIPlugin from 'phaser3-rex-plugins/templates/ui/ui-plugin.js'
import GameScene from './scenes/GameScene'
import HUDScene from './scenes/HUDScene'

const config = {
    type: Phaser.WEBGL,

    physics: {
        default: 'arcade',
        arcade: {
            // debug: true,
            gravity: { x: 0, y: 0 },
        },
    },
    scale: {
        width: CANVAS_WIDTH,
        height:
            window.innerHeight > window.innerWidth
                ? (CANVAS_WIDTH * window.innerHeight) / window.innerWidth
                : CANVAS_HEIGHT,
        parent: 'phaser-game',
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    plugins: {
        scene: [
            {
                key: 'rexUI',
                plugin: UIPlugin,
                mapping: 'rexUI',
            },
        ],
    },
    roundPixels: true,
    backgroundColor: '0xf4f1ea',
    scene: [BootScene, GameScene, HUDScene],
}

export default new Phaser.Game(config)
