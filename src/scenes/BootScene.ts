import Phaser from 'phaser'
import { CHALLENGES, CHALLENGES_CONFIG } from '../constant/Challenges'
import GameManager from '../manager/GameManager'
import { GameState } from '../GameState'

export default class BootScene extends Phaser.Scene {
    constructor() {
        super('preload')
    }

    init() {
        GameManager.init()
    }

    preload() {
        // Keep the loading screen visible, while allowing more assets to download in parallel.
        this.load.maxParallelDownloads = 8
        const centerX = this.scale.width / 2
        const centerY = this.scale.height / 2
        const title = this.add.text(centerX, centerY - 28, 'LOADING', {
            fontFamily: 'Arial, sans-serif', fontSize: '16px', color: '#777d80',
            letterSpacing: 3,
        }).setOrigin(0.5).setDepth(10000)
        const track = this.add.rectangle(centerX, centerY + 12, 180, 3, 0xdedbd5)
            .setOrigin(0.5).setDepth(10000)
        const fill = this.add.rectangle(centerX - 90, centerY + 12, 0, 3, 0x8f9699)
            .setOrigin(0, 0.5).setDepth(10001)
        const percent = this.add.text(centerX, centerY + 32, '0%', {
            fontFamily: 'Arial, sans-serif', fontSize: '12px', color: '#92989a',
        }).setOrigin(0.5).setDepth(10000)

        this.load.on('progress', (value: number) => {
            fill.width = 180 * value
            percent.setText(Math.round(value * 100) + '%')
        })
        this.load.on('complete', () => {
            title.destroy()
            track.destroy()
            fill.destroy()
            percent.destroy()
            GameManager.updateGameState(GameState.READY, this)
            console.log('Loading complete')
        })

        this.load.spritesheet('ball', 'assets/textures/balls-atlas.png', {
            frameWidth: 210,
            frameHeight: 210,
        })

        this.load.spritesheet('basket', 'assets/textures/basket-sheet.png', {
            frameWidth: 354,
            frameHeight: 56.5,
        })

        this.load.spritesheet('help', 'assets/textures/help-sheet.png', {
            frameWidth: 215,
            frameHeight: 1960 / 6,
        })

        this.load.spritesheet('tail', 'assets/textures/tails-atlas.png', {
            frameWidth: 261,
            frameHeight: 261,
        })

        this.load.image('net', 'assets/textures/net.png')
        this.load.image('logo', 'assets/textures/logo.png')
        this.load.image('star', 'assets/textures/star.png')
        this.load.image('mini-wall', 'assets/textures/obstacles/miniwall.png')
        this.load.image('bouncer', 'assets/textures/obstacles/bouncer.png')
        this.load.image('shield', 'assets/textures/obstacles/shield_2.png')

        // Shop
        this.load.image('item', 'assets/textures/shop/item.png')
        this.load.image('shop-line', 'assets/textures/shop/shop-line.png')
        this.load.image('top-ornament', 'assets/textures/shop/top-ornament.png')

        // Buttons
        this.load.image('reset-btn', 'assets/textures/btnreset.png')
        this.load.image('settings-btn', 'assets/textures/btnsettings.png')
        this.load.image('settings-mainmenu-btn', 'assets/textures/btnsettings-mainmenu.png')
        this.load.image('settings-pause-btn', 'assets/textures/btnsettings-pause.png')
        this.load.image('share-btn', 'assets/textures/btnshare.png')
        this.load.image('pause-btn', 'assets/textures/btnpause.png')
        this.load.image('resume-btn', 'assets/textures/btnresume.png')
        this.load.image('mainmenu-btn', 'assets/textures/btnmainmenu.png')
        this.load.image('customize-mainmenu-btn', 'assets/textures/btncustomize-mainmenu.png')
        this.load.image('customize-btn', 'assets/textures/btncustomize.png')
        this.load.image('challenges-btn', 'assets/textures/btnchallenges.png')
        this.load.image('back-btn', 'assets/textures/btnback.png')
        this.load.image('cleardata-btn', 'assets/textures/btncleardata.png')
        this.load.image('unlimited-btn', 'assets/textures/btnunlimited.png')

        this.load.spritesheet('rounded-btn', 'assets/textures/btnrounded-sheet.png', {
            frameHeight: 122,
            frameWidth: 224,
        })

        this.load.image('time-btn', 'assets/textures/challenges/time-btn.png')
        this.load.image('time-btn-2', 'assets/textures/challenges/time-btn-2.png')
        this.load.image('score-btn', 'assets/textures/challenges/score-btn.png')
        this.load.image('score-btn-2', 'assets/textures/challenges/score-btn-2.png')
        this.load.image('bounce-btn', 'assets/textures/challenges/bounce-btn.png')
        this.load.image('bounce-btn-2', 'assets/textures/challenges/bounce-btn-2.png')
        this.load.image('no-aim-btn', 'assets/textures/challenges/no-aim-btn.png')
        this.load.image('no-aim-btn-2', 'assets/textures/challenges/no-aim-btn-2.png')
        this.load.image('time-icon', 'assets/textures/challenges/time-icon.png')
        this.load.image('time-icon-2', 'assets/textures/challenges/time-icon-2.png')
        this.load.image('score-icon', 'assets/textures/challenges/score-icon.png')
        this.load.image('score-icon-2', 'assets/textures/challenges/score-icon-2.png')
        this.load.image('bounce-icon', 'assets/textures/challenges/bounce-icon.png')
        this.load.image('bounce-icon-2', 'assets/textures/challenges/bounce-icon-2.png')
        this.load.image('no-aim-icon', 'assets/textures/challenges/no-aim-icon.png')
        this.load.image('no-aim-icon-2', 'assets/textures/challenges/no-aim-icon-2.png')
        this.load.image('challenge-popup', 'assets/textures/challenges/popup.png')
        this.load.image('challenge-btn', 'assets/textures/challenges/btn.png')
        this.load.image('challenge-popup-bg', 'assets/textures/challenges/bg.png')
        this.load.image('attempt-active', 'assets/textures/challenges/attempt-active.png')
        this.load.image('attempt-inactive', 'assets/textures/challenges/attempt-inactive.png')

        // Effects
        this.load.image('e3', 'assets/textures/e3.png')
        this.load.image('e4', 'assets/textures/e4.png')
        this.load.image('circle', 'assets/textures/circle.png')
        this.load.glsl({
            key: 'shader',
            url: 'assets/shaders/shader.frag',
        })

        this.load.bitmapFont('triomphe', 'assets/fonts/triomphe.png', 'assets/fonts/triomphe.xml')

        this.loadAudio()
    }

    private loadAudio(): void {
        for (let i = 1; i <= 10; i++) {
            this.load.audio(i.toString(), `assets/audios/notes/${i}.mp3`)
        }

        this.load.audio('star', `assets/audios/star.mp3`)
        this.load.audio('wall-hit', `assets/audios/wall-hit.mp3`)
        this.load.audio('combo-start', `assets/audios/combo-start.mp3`)
        this.load.audio('combo-shoot', `assets/audios/combo-shoot.mp3`)
        this.load.audio('combo-hit', `assets/audios/combo-hit.mp3`)
        this.load.audio('release', `assets/audios/release.mp3`)
        this.load.audio('game-over', `assets/audios/game-over.mp3`)
        this.load.audio('timer-buzz', `assets/audios/timer-buzz.mp3`)
    }

    private loadChallengeLevels(): void {
        for (let i = 1; i <= CHALLENGES_CONFIG[CHALLENGES.TIME].levels; i++) {
            this.load.tilemapTiledJSON(`time-${i}`, `assets/challenges/time/${i}.json`)
        }

        for (let i = 1; i <= CHALLENGES_CONFIG[CHALLENGES.SCORE].levels; i++) {
            this.load.tilemapTiledJSON(`score-${i}`, `assets/challenges/score/${i}.json`)
        }

        for (let i = 1; i <= CHALLENGES_CONFIG[CHALLENGES.BOUNCE].levels; i++) {
            this.load.tilemapTiledJSON(`bounce-${i}`, `assets/challenges/bounce/${i}.json`)
        }

        for (let i = 1; i <= CHALLENGES_CONFIG[CHALLENGES.NO_AIM].levels; i++) {
            this.load.tilemapTiledJSON(`no-aim-${i}`, `assets/challenges/no-aim/${i}.json`)
        }
    }
}
