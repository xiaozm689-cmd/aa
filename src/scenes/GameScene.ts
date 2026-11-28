import Phaser from 'phaser'
import DotLineManager from '../manager/DotLineManager'
import Ball from '../objects/Ball'
import SkinManager from '../manager/SkinManager'
import { CANVAS_WIDTH } from '../constant/CanvasSize'

import PopUpManager from '../manager/PopUpManager'
import { GameState } from '../GameState'
import GameManager from '../manager/GameManager'
import PlayerDataManager from '../manager/PlayerDataManager'
import SoundManager from '../manager/SoundManager'
import NormalGame from './screens/NormalGame'
import ChallengeGame from './screens/challenge/ChallengeGame'
import ProgressManager from '../manager/ProgressManager'
import ScoreManager from '../manager/ScoreManager'
import StarManager from '../manager/StarManager'

export default class GameScene extends Phaser.Scene {
    private ball: Ball
    private fakeBall: Phaser.GameObjects.Arc
    private camera: Phaser.Cameras.Scene2D.Camera
    private draggingZone: Phaser.GameObjects.Rectangle
    private walls: Phaser.GameObjects.Rectangle[] = []
    private wallHitAt: number[] = [0, 0]
    private wallChangeCount = 0
    private wallChangeText: Phaser.GameObjects.Text

    private gameScreen: NormalGame
    private challenge: ChallengeGame

    constructor() {
        super('game')
    }

    init() {
        DotLineManager.init(this)
        SkinManager.init()
        PopUpManager.init(this)
        SoundManager.init(this)
        ProgressManager.init()
        ScoreManager.init()
        StarManager.init()
    }

    create() {
        this.createBackground()
        this.createArcadeHud()
        this.createBall()

        if (GameManager.getCurrentState() === GameState.READY) {
            this.gameScreen = new NormalGame({ scene: this }, this.ball)
        } else if (GameManager.getCurrentState() === GameState.CHALLENGE_READY) {
            this.challenge = new ChallengeGame({ scene: this }, this.ball)
            this.challenge.loadChallengeLevel(this.registry.get('challenge'))
        }

        this.initializeVariables()
        this.createDraggingZone()
        this.createWalls()
        this.configureCamera()
    }

    private createBackground(): void {
        // A clean, uninterrupted warm-white playfield. No dots, grain or decorative lines.
        this.add
            .rectangle(0, 0, CANVAS_WIDTH, this.scale.height, 0xf5f2ec)
            .setOrigin(0)
            .setScrollFactor(0)
            .setDepth(-10000)
    }

    private createArcadeHud(): void {
        const scoreLabel = this.add
            .text(CANVAS_WIDTH / 2, 24, 'SCORE', {
                fontFamily: 'Arial, sans-serif',
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#99958c',
                letterSpacing: 3,
            })
            .setOrigin(0.5, 0)
            .setScrollFactor(0)
            .setDepth(20000)

        const scoreText = this.add
            .text(CANVAS_WIDTH / 2, 40, '0', {
                fontFamily: 'Arial, sans-serif',
                fontSize: '34px',
                fontStyle: 'bold',
                color: '#262522',
            })
            .setOrigin(0.5, 0)
            .setScrollFactor(0)
            .setDepth(20000)

        const comboText = this.add
            .text(CANVAS_WIDTH / 2, 82, 'STREAK  0×', {
                fontFamily: 'Arial, sans-serif',
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#f07836',
                letterSpacing: 1,
            })
            .setOrigin(0.5, 0)
            .setScrollFactor(0)
            .setDepth(20000)

        this.wallChangeText = this.add
            .text(CANVAS_WIDTH / 2, 108, '改变 +0', {
                fontFamily: 'Arial, sans-serif',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#b5afa4',
                letterSpacing: 1,
            })
            .setOrigin(0.5, 0)
            .setScrollFactor(0)
            .setDepth(20000)

        const updateScore = (score: number) => {
            scoreText.setText(score.toString())
            this.tweens.add({
                targets: scoreText,
                scale: 1.12,
                duration: 90,
                yoyo: true,
                ease: 'Quad.out',
            })
        }
        const updateCombo = (combo: number) => {
            comboText.setText(combo > 1 ? 'STREAK  ' + (combo - 1) + '×' : 'STREAK  0×')
            comboText.setScale(combo >= 4 ? 1.16 : 1)
            comboText.setColor(combo >= 4 ? '#e85f2a' : '#f07836')
        }

        ScoreManager.emitter.on('score-updated', updateScore)
        ProgressManager.emitter.on('combo-changed', updateCombo)
        this.events.once('shutdown', () => {
            ScoreManager.emitter.off('score-updated', updateScore)
            ProgressManager.emitter.off('combo-changed', updateCombo)
        })

        updateScore(ScoreManager.getScore())
        updateCombo(ProgressManager.getCombo())
    }

    private initializeVariables() {
        this.camera = this.cameras.main
        this.sound.setMute(!PlayerDataManager.getPlayerData().settings.sound)
    }

    private createBall(): void {
        this.ball = new Ball({
            scene: this,
            x: CANVAS_WIDTH * 0.26,
            y: this.scale.height * 0.75,
            texture: 'ball',
            frame: SkinManager.getCurrentSkin(),
        })
            .setDepth(1)
            .setName('Ball')
            .setCircle(100)
            .setScale(0.32)
            .setDepth(0)
            .setGravityY(1200)
            .setFriction(0)
        this.fakeBall = this.add.circle(CANVAS_WIDTH / 2, this.ball.y, 0)
    }

    private createDraggingZone(): void {
        this.draggingZone = this.add
            .rectangle(
                CANVAS_WIDTH * 0.5,
                this.scale.height * 0.5,
                CANVAS_WIDTH,
                this.scale.height,
                0,
                0
            )
            .setInteractive({ draggable: true })
    }

    private createWalls(): void {
        const wallPositions = [
            { x: 0, y: this.scale.height * 0.5, origin: { x: 1, y: 0.5 } },
            { x: CANVAS_WIDTH, y: this.scale.height * 0.5, origin: { x: 0, y: 0.5 } },
        ]

        this.walls = wallPositions.map((position) =>
            this.add
                .rectangle(position.x, position.y, 50, this.scale.height * 3, 0xe9e5dd)
                .setOrigin(position.origin.x, position.origin.y)
                .setAlpha(0)
        )

        this.walls.forEach((wall, index) => {
            this.physics.add.existing(wall)
            ;(wall.body as Phaser.Physics.Arcade.Body).setImmovable(true).moves = false
            this.physics.add.collider(this.ball, wall, () => {
                // Arcade can report contact on consecutive frames; keep one clean impact per touch.
                const now = this.time.now
                if (now - this.wallHitAt[index] < 180) return
                this.wallHitAt[index] = now

                SoundManager.playWallHitSound()
                const color = SkinManager.getCurrentSkinColors()[0]
                const impactX = index === 0 ? 4 : CANVAS_WIDTH - 4
                const impactY = this.ball.y
                const velocity = this.ball.body
                    ? this.ball.body.velocity.clone()
                    : new Phaser.Math.Vector2(index === 0 ? -500 : 500, 0)

                this.createWallShatterEffect(index, impactX, impactY, velocity, color)

                this.wallChangeCount += 1
                this.wallChangeText
                    .setText('改变 +' + this.wallChangeCount)
                    .setColor('#f07836')
                    .setScale(1.18)
                this.tweens.add({
                    targets: this.wallChangeText,
                    scale: 1,
                    duration: 180,
                    ease: 'Back.out',
                })

                if (this.ball.body) {
                    this.ball.setVelocity(
                        this.ball.body.velocity.x * 1.06,
                        this.ball.body.velocity.y * 1.06
                    )
                }

                this.cameras.main.shake(55, 0.0015)
                ProgressManager.setBounce(ProgressManager.getBounce() + 1)
            })
        })
    }

    private createWallShatterEffect(
        wallIndex: number,
        x: number,
        y: number,
        velocity: Phaser.Math.Vector2,
        color: number
    ): void {
        const inward = wallIndex === 0 ? 1 : -1
        const speed = Math.max(velocity.length(), 500)
        const direction = velocity.clone().normalize()

        // Brief ball compression plus a restrained camera tremor.
        const ballScale = this.ball.scaleX
        this.tweens.add({
            targets: this.ball,
            scaleX: ballScale * 1.1,
            scaleY: ballScale * 0.91,
            duration: 55,
            yoyo: true,
            ease: 'Quad.out',
        })

        // Translucent expanding half-rings: the visible half reads as air pressure
        // rippling away from the invisible wall and into the playfield.
        for (let i = 0; i < 3; i++) {
            const ripple = this.add
                .ellipse(x + inward * 2, y, 12, 74 + i * 15)
                .setStrokeStyle(i === 0 ? 3 : 2, i === 0 ? 0xf07836 : color, 0.58 - i * 0.12)
                .setFillStyle(0xffffff, 0)
                .setDepth(11)
                .setScale(0.2, 0.82 + i * 0.12)

            this.tweens.add({
                targets: ripple,
                x: x + inward * (34 + i * 13),
                scaleX: 7.5 + i * 1.4,
                scaleY: 1.18 + i * 0.12,
                alpha: 0,
                duration: 300 + i * 55,
                delay: i * 35,
                ease: 'Cubic.out',
                onComplete: () => ripple.destroy(),
            })
        }

        // Fine air-stream lines bend and stretch inward from the impact point.
        for (let i = 0; i < 7; i++) {
            const offsetY = (i - 3) * 8
            const length = Phaser.Math.Clamp(speed * 0.075, 42, 78) *
                Phaser.Math.FloatBetween(0.72, 1.18)
            const stream = this.add.graphics().setDepth(10)
            stream.lineStyle(i % 3 === 0 ? 3 : 1.5, i % 3 === 0 ? 0xf07836 : color, 0.48)
            stream.beginPath()
            stream.moveTo(x + inward * 4, y + offsetY)
            stream.lineTo(x + inward * length * 0.45, y + offsetY * 0.72 - 4)
            stream.lineTo(x + inward * length, y + offsetY * 0.45)
            stream.strokePath()

            this.tweens.add({
                targets: stream,
                x: inward * Phaser.Math.Between(12, 28),
                alpha: 0,
                duration: Phaser.Math.Between(190, 280),
                ease: 'Quad.out',
                onComplete: () => stream.destroy(),
            })
        }

        // A soft glow at the wall edge anchors the pressure wave visually.
        const glow = this.add
            .ellipse(x + inward * 3, y, 9, 66, 0xf07836, 0.2)
            .setDepth(9)
        this.tweens.add({
            targets: glow,
            scaleY: 1.5,
            alpha: 0,
            duration: 190,
            ease: 'Quad.out',
            onComplete: () => glow.destroy(),
        })

        // Keep a short tail behind the ball to connect the impact to its motion.
        const trailLength = Phaser.Math.Clamp(speed * 0.045, 24, 46)
        const trail = this.add.graphics().setDepth(6)
        const tailX = this.ball.x - direction.x * trailLength
        const tailY = this.ball.y - direction.y * trailLength
        trail.lineStyle(10, color, 0.16)
        trail.beginPath()
        trail.moveTo(tailX, tailY)
        trail.lineTo(this.ball.x, this.ball.y)
        trail.strokePath()
        trail.lineStyle(3, 0xf07836, 0.32)
        trail.beginPath()
        trail.moveTo(tailX, tailY)
        trail.lineTo(this.ball.x, this.ball.y)
        trail.strokePath()
        this.tweens.add({
            targets: trail,
            alpha: 0,
            duration: 150,
            onComplete: () => trail.destroy(),
        })
    }

    private configureCamera(): void {
        this.input.dragDistanceThreshold = 10
        this.camera.scrollY = this.fakeBall.y - this.scale.height * 0.75
        this.camera.startFollow(this.fakeBall, false, 0, 0.01, 0, this.scale.height * 0.25)
    }

    update(time: number, delta: number): void {
        if (this.gameScreen) this.gameScreen.update(time, delta)
        if (this.challenge) this.challenge.update(time, delta)
        this.ball.update(time, delta)
        this.draggingZone.y = this.ball.y
        this.fakeBall.y = this.ball.y
        this.walls[0].y = this.ball.y
        this.walls[1].y = this.ball.y
    }
}
