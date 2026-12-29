// Optional external interoperability test. Build with Open Game Tools ogt_vox.h.
// Input is a VOX file on stdin. Stdout is a little-endian binary report for
// check.mjs. Exercise the public API without reimplementing a VOX parser.
#include <cstdio>
#include <cstdint>
#include <vector>
#include <cstdlib>
#define OGT_VOX_IMPLEMENTATION
#include "ogt_vox.h"

static void number(int32_t value) {
    uint32_t v = static_cast<uint32_t>(value);
    for (int i=0;i<4;i++) std::putchar((v>>(8*i))&255);
}
int main(int argc, char** argv) {
    std::vector<uint8_t> source;
    uint8_t block[16384];
    while (const size_t n=std::fread(block,1,sizeof(block),stdin))
        source.insert(source.end(),block,block+n);
    const uint32_t flags = k_read_scene_flags_groups | k_read_scene_flags_keyframes |
        k_read_scene_flags_keep_empty_models_instances | k_read_scene_flags_keep_duplicate_models;
    const auto* s=ogt_vox_read_scene_with_flags(source.data(),(uint32_t)source.size(),flags);
    if (!s) return 2;
    number(s->file_version); number(s->num_models); number(s->num_instances);
    number(s->num_groups); number(s->num_layers);
    number(s->anim_range_start); number(s->anim_range_end);
    for(int i=0;i<256;i++) {
        const auto& c = s->palette.color[i];
        number((c.r<<16)+(c.g<<8)+c.b);
    }
    for(uint32_t i=0;i<s->num_models;i++) {
        const auto* m=s->models[i];
        if (!m) return 3;
        number(m->size_x); number(m->size_y); number(m->size_z);
        std::fwrite(m->voxel_data,1,size_t(m->size_x)*m->size_y*m->size_z,stdout);
    }
    for (int j=1;j<argc;j++) {
        const uint32_t frame=static_cast<uint32_t>(std::atoi(argv[j]));
        for(uint32_t i=0;i<s->num_instances;i++) {
            const auto* instance=s->instances+i;
            const auto m=ogt_vox_sample_instance_transform_global(instance,frame,s);
            number(ogt_vox_sample_instance_model(instance,frame));
            number(instance->layer_index);
            number(instance->hidden?1:0);
            number(m.m30);number(m.m31);number(m.m32);
            number(m.m00+2*m.m10+3*m.m20);
            number(m.m01+2*m.m11+3*m.m21);
            number(m.m02+2*m.m12+3*m.m22);
        }
    }
    ogt_vox_destroy_scene(s);
}
