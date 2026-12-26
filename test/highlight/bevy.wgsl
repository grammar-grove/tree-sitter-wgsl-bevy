#define_import_path bevy_pbr::types
// <- keyword.directive
//                  ^ namespace
#import bevy_pbr::view as v
// <- keyword.directive
//      ^ namespace
//                     ^ keyword
//                        ^ namespace
#ifdef PREPASS
// <- keyword.directive
//     ^ constant
#else if N > 1
// <- keyword.directive
#endif
// <- keyword.directive
virtual fn a() {}
// <- keyword
//         ^ function
override fn lighting::a() {}
// <- keyword
//                    ^ function
