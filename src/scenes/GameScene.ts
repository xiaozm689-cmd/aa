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

        // A tiny squash-and-stretch sells the basketball's contact with the wall.
        const ballScale = this.ball.scaleX
        this.tweens.add({
            targets: this.ball,
            scaleX: ballScale * 1.13,
            scaleY: ballScale * 0.88,
            duration: 65,
            yoyo: true,
            ease: 'Quad.out',
        })
        const direction = velocity.clone().normalize()

        // A quick warm flash makes the otherwise invisible collision boundary readable.
        const wallFlash = this.add
            .rectangle(x + inward * 5, y, 7, 82, color, 0.78)
            .setDepth(8)
        this.tweens.add({
            targets: wallFlash,
            scaleY: 1.25,
            alpha: 0,
            duration: 230,
            ease: 'Quad.out',
            onComplete: () => wallFlash.destroy(),
        })

        // Fine crack lines radiate from the exact point of impact.
        const cracks = this.add.graphics().setDepth(9)
        cracks.lineStyle(2, color, 0.9)
        for (let i = 0; i < 5; i++) {
            const side = i % 2 === 0 ? -1 : 1
            const startY = y + (i - 2) * 4
            cracks.beginPath()
            cracks.moveTo(x + inward * 2, startY)
            cracks.lineTo(x + inward * (10 + i * 2), startY + side * (10 + i * 4))
            cracks.lineTo(x + inward * (18 + i * 2), startY + side * (18 + i * 5))
            cracks.strokePath()
        }
        this.tweens.add({
            targets: cracks,
            alpha: 0,
            duration: 210,
            onComplete: () => cracks.destroy(),
        })

        // Angular wall fragments burst inward, like tiny pieces breaking off the edge.
        for (let i = 0; i < 10; i++) {
            const shardColor = i % 3 === 0 ? 0xf07836 : color
            const shard = this.add
                .triangle(
                    x + inward * 5,
                    y,
                    -4,
                    -5,
                    5,
                    -1,
                    -2,
                    6,
                    shardColor,
                    0.95
                )
                .setDepth(12)
                .setRotation(Phaser.Math.FloatBetween(0, Math.PI * 2))

            const vx = inward * Phaser.Math.FloatBetween(65, 190) +
                Phaser.Math.FloatBetween(-35, 35)
            const vy = Phaser.Math.FloatBetween(-210, 210)
            this.tweens.add({
                targets: shard,
                x: shard.x + vx * 0.22,
                y: shard.y + vy * 0.22,
                rotation: shard.rotation + Phaser.Math.FloatBetween(-3, 3),
                alpha: 0,
                scale: Phaser.Math.FloatBetween(0.35, 0.8),
                duration: Phaser.Math.Between(220, 360),
                ease: 'Quad.out',
                onComplete: () => shard.destroy(),
            })
        }

        // A short directional streak follows the ball's incoming movement.
        const trail = this.add.graphics().setDepth(6)
        const trailLength = Phaser.Math.Clamp(speed * 0.055, 28, 58)
        const tailX = this.ball.x - direction.x * trailLength
        const tailY = this.ball.y - direction.y * trailLength
        trail.lineStyle(12, color, 0.22)
        trail.beginPath()
        trail.moveTo(tailX, tailY)
        trail.lineTo(this.ball.x, this.ball.y)
        trail.strokePath()
        trail.lineStyle(4, 0xf07836, 0.42)
        trail.beginPath()
        trail.moveTo(tailX + direction.y * 3, tailY - direction.x * 3)
        trail.lineTo(this.ball.x, this.ball.y)
        trail.strokePath()
        this.tweens.add({
            targets: trail,
            alpha: 0,
            duration: 170,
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
