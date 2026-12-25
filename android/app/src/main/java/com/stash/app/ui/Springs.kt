package com.stash.app.ui

import androidx.dynamicanimation.animation.DynamicAnimation
import androidx.dynamicanimation.animation.FloatValueHolder
import androidx.dynamicanimation.animation.SpringAnimation
import androidx.dynamicanimation.animation.SpringForce

/**
 * A single animated scalar backed by androidx SpringAnimation (real spring
 * physics with overshoot). Canvas views read [value] every frame.
 */
class SpringValue(
    initial: Float = 0f,
    var stiffness: Float = SpringForce.STIFFNESS_MEDIUM,
    var damping: Float = SpringForce.DAMPING_RATIO_LOW_BOUNCY,
    private val onChange: () -> Unit
) {
    private val holder = FloatValueHolder(initial)
    private var settledValue = initial
    private val anim: SpringAnimation = SpringAnimation(holder).apply {
        setMinimumVisibleChange(DynamicAnimation.MIN_VISIBLE_CHANGE_PIXELS)
        addUpdateListener { _, value, _ ->
            settledValue = value
            onChange()
        }
    }

    val value: Float get() = holder.value
    val isRunning: Boolean get() = anim.isRunning

    fun animateTo(
        target: Float,
        velocity: Float = 0f,
        stiffness: Float = this.stiffness,
        damping: Float = this.damping
    ) {
        this.stiffness = stiffness
        this.damping = damping
        anim.cancel()
        anim.spring = SpringForce(target).apply {
            this.stiffness = this@SpringValue.stiffness
            dampingRatio = this@SpringValue.damping
        }
        anim.setStartValue(holder.value)
        anim.setStartVelocity(velocity)
        anim.start()
    }

    fun snapTo(target: Float) {
        anim.cancel()
        holder.value = target
        settledValue = target
        onChange()
    }

    fun stop() {
        anim.cancel()
    }
}

object Springish {
    const val SNAPPY_STIFFNESS = 420f
    const val SNAPPY_DAMPING = 0.78f
    const val POP_STIFFNESS = 900f
    const val POP_DAMPING = 0.55f
    const val SOFT_STIFFNESS = 220f
    const val SOFT_DAMPING = 0.85f
    const val BOUNCY_STIFFNESS = 320f
    const val BOUNCY_DAMPING = 0.42f
}

/** Cheap deterministic hash noise so particle fields look organic but stable. */
object Noise {
    fun hash(x: Int): Float {
        var h = x * 374761393 + 668265263
        h = (h xor (h shr 13)) * 1274126177
        h = h xor (h shr 16)
        return ((h and 0x7FFFFFFF) % 10000) / 10000f
    }

    fun wobble(seed: Int, phase: Float, amp: Float): Float =
        (hash(seed) * 6.283f + phase).let { kotlin.math.sin(it) * amp }
}
