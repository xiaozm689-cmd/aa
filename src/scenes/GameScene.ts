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
                const impactX = index === 0 ? 3 : CANVAS_WIDTH - 3
                this.createWallShatterEffect(index, impactX, this.ball.y)

                if (this.ball.body) {
                    this.ball.setVelocity(
                        this.ball.body.velocity.x * 1.06,
                        this.ball.body.velocity.y * 1.06
                    )
                }

                ProgressManager.setBounce(ProgressManager.getBounce() + 1)
            })
        })
    }

    private createWallShatterEffect(wallIndex: number, x: number, y: number): void {
        const inward = wallIndex === 0 ? 1 : -1

        // Two short grey air streams curl around the ball's upper and lower edge.
        for (let i = 0; i < 2; i++) {
            const direction = i === 0 ? -1 : 1
            const wind = this.add.graphics().setDepth(10)
            wind.lineStyle(2, 0x92999b, 0.42)
            wind.beginPath()
            wind.moveTo(x + inward * 2, y + direction * 1)
            wind.lineTo(x + inward * 7, y + direction * 5)
            wind.lineTo(x + inward * 13, y + direction * 12)
            wind.lineTo(x + inward * 17, y + direction * 19)
            wind.strokePath()

            this.tweens.add({
                targets: wind,
                alpha: 0,
                duration: 190,
                delay: i * 18,
                ease: 'Quad.out',
                onComplete: () => wind.destroy(),
            })
        }

        // A small, soft contact shadow gives the impact a little more depth.
        const contactShadow = this.add
            .ellipse(x + inward * 2, y, 7, 25, 0x777d80, 0.16)
            .setDepth(9)
        this.tweens.add({
            targets: contactShadow,
            alpha: 0,
            scaleX: 0.55,
            scaleY: 0.8,
            duration: 145,
            ease: 'Quad.out',
            onComplete: () => contactShadow.destroy(),
        })

        // Brief, subtle squash and release. The ball returns to its normal 0.32 scale.
        this.tweens.add({
            targets: this.ball,
            scaleX: 0.29,
            scaleY: 0.35,
            duration: 55,
            yoyo: true,
            ease: 'Quad.out',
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
