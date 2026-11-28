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

        // Stronger grey air-pressure waves: broad, layered and clearly visible,
        // while staying neutral (no yellow/orange impact flash).
        for (let i = 0; i < 5; i++) {
            const radiusX = 30 + i * 10
            const radiusY = 48 + i * 15
            const arc = this.add.graphics().setPosition(x + inward * 2, y).setDepth(11)
            arc.lineStyle(i < 2 ? 4 : 3, i < 2 ? 0x92989b : 0xb0b5b7, 0.72 - i * 0.08)
            const points: Phaser.Geom.Point[] = []
            for (let step = 0; step <= 24; step++) {
                const angle = -Math.PI / 2 + (Math.PI * step) / 24
                points.push(new Phaser.Geom.Point(
                    inward * radiusX * Math.cos(angle),
                    radiusY * Math.sin(angle)
                ))
            }
            arc.strokePoints(points, false, false)
            arc.setScale(0.24, 0.72)
            this.tweens.add({
                targets: arc,
                x: x + inward * (18 + i * 7),
                scaleX: 1.9 + i * 0.1,
                scaleY: 1.2,
                alpha: 0,
                duration: 420 + i * 45,
                delay: i * 32,
                ease: 'Cubic.out',
                onComplete: () => arc.destroy(),
            })
        }

        // Fine grey wind streaks sweep inward with the pressure wave.
        for (let i = 0; i < 9; i++) {
            const offsetY = (i - 4) * 10
            const length = Phaser.Math.Clamp(speed * 0.085, 52, 92) *
                Phaser.Math.FloatBetween(0.8, 1.15)
            const streak = this.add.graphics().setDepth(10)
            streak.lineStyle(i % 3 === 0 ? 3 : 2, 0x9da3a5, i % 3 === 0 ? 0.62 : 0.42)
            streak.beginPath()
            streak.moveTo(x + inward * 3, y + offsetY)
            streak.lineTo(x + inward * length * 0.5, y + offsetY * 0.78 - 5)
            streak.lineTo(x + inward * length, y + offsetY * 0.48)
            streak.strokePath()
            this.tweens.add({
                targets: streak,
                x: inward * Phaser.Math.Between(20, 36),
                alpha: 0,
                duration: Phaser.Math.Between(250, 360),
                ease: 'Quad.out',
                onComplete: () => streak.destroy(),
            })
        }

        // Keep a short tail behind the ball to connect the impact to its motion.
        const trailLength = Phaser.Math.Clamp(speed * 0.045, 24, 46)
        const trail = this.add.graphics().setDepth(6)
        const tailX = this.ball.x - direction.x * trailLength
        const tailY = this.ball.y - direction.y * trailLength
        trail.lineStyle(10, 0x9da3a5, 0.22)
        trail.beginPath()
        trail.moveTo(tailX, tailY)
        trail.lineTo(this.ball.x, this.ball.y)
        trail.strokePath()
        trail.lineStyle(3, 0x777f82, 0.42)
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
